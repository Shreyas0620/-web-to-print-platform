import crypto from "crypto";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendTransactionalEmail } from "@/lib/email/resend";
import {
  MAX_ARTWORK_FILE_BYTES,
  validateMagicBytes,
} from "@/lib/security/file-validation";

function isValidProofFile(
  buffer: Buffer,
  filename: string,
  mimeType: string
): { valid: boolean; ext?: "png" | "jpg" | "pdf"; contentType?: string } {
  const ext = path.extname(filename).replace(".", "").toLowerCase();
  if (ext === "png" && (mimeType === "image/png" || mimeType === "application/octet-stream")) {
    return validateMagicBytes(buffer, "png")
      ? { valid: true, ext: "png", contentType: "image/png" }
      : { valid: false };
  }
  if ((ext === "jpg" || ext === "jpeg") && (mimeType === "image/jpeg" || mimeType === "image/jpg" || mimeType === "application/octet-stream")) {
    const isJpeg =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
    return isJpeg
      ? { valid: true, ext: "jpg", contentType: "image/jpeg" }
      : { valid: false };
  }
  if (ext === "pdf" && (mimeType === "application/pdf" || mimeType === "application/octet-stream")) {
    return validateMagicBytes(buffer, "pdf")
      ? { valid: true, ext: "pdf", contentType: "application/pdf" }
      : { valid: false };
  }
  return { valid: false };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: orderId } = await params;
    const session = await getAuthenticatedSession();
    if (!session || !session.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let adminNotes = "";
    let previewDataUrl: string | null = null;
    let uploadedFile: File | null = null;

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      adminNotes = String(formData.get("adminNotes") ?? "");
      const maybeFile = formData.get("file");
      if (maybeFile instanceof File && maybeFile.size > 0) {
        uploadedFile = maybeFile;
      }
    } else {
      const body = await req.json();
      adminNotes = typeof body.adminNotes === "string" ? body.adminNotes : "";
      previewDataUrl =
        typeof body.previewDataUrl === "string" ? body.previewDataUrl : null;
    }

    const admin = createAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select("id, order_number, customer_id, billing_details, proofs(version_number)")
      .eq("id", orderId)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const existingProofs = (order.proofs ?? []) as Array<{ version_number: number }>;
    const nextVersion =
      existingProofs.length > 0
        ? Math.max(...existingProofs.map((p) => p.version_number)) + 1
        : 1;

    let previewStoragePath: string | null = null;
    let artworkHash = crypto
      .createHash("sha256")
      .update(`${orderId}-v${nextVersion}-${Date.now()}`)
      .digest("hex");

    if (uploadedFile) {
      if (uploadedFile.size > MAX_ARTWORK_FILE_BYTES) {
        return NextResponse.json(
          { error: "Proof file must be under 25 MB." },
          { status: 400 }
        );
      }
      const buf = Buffer.from(await uploadedFile.arrayBuffer());
      const check = isValidProofFile(buf, uploadedFile.name, uploadedFile.type);
      if (!check.valid || !check.ext || !check.contentType) {
        return NextResponse.json(
          { error: "Unsupported proof file. Allowed: PNG, JPG, PDF." },
          { status: 400 }
        );
      }

      artworkHash = crypto.createHash("sha256").update(buf).digest("hex");
      const storagePath = `${order.customer_id}/${order.order_number}_v${nextVersion}_${Date.now()}.${check.ext}`;

      const { error: uploadErr } = await admin.storage
        .from("proofs")
        .upload(storagePath, buf, {
          contentType: check.contentType,
          upsert: false,
        });

      if (uploadErr) {
        console.error("[admin/proofs] storage upload error:", uploadErr);
        return NextResponse.json(
          { error: "Failed to upload proof file to storage." },
          { status: 500 }
        );
      }
      previewStoragePath = storagePath;
    }

    // Supersede any prior proofs so only the newest version is active
    await admin
      .from("proofs")
      .update({ status: "superseded" })
      .eq("order_id", orderId)
      .in("status", ["pending_review", "revision_requested", "approved"]);

    const { data: created, error } = await admin
      .from("proofs")
      .insert({
        order_id: orderId,
        customer_id: order.customer_id,
        version_number: nextVersion,
        status: "pending_review",
        preview_storage_path: previewStoragePath,
        preview_data_url: previewDataUrl,
        artwork_hash: artworkHash,
        admin_notes: adminNotes,
        created_by: session.userId,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Failed to create proof" }, { status: 500 });
    }

    await admin.from("notifications").insert({
      user_id: order.customer_id,
      type: "proof_ready",
      title: `Proof v${nextVersion} Ready`,
      message: `Proof v${nextVersion} for order ${order.order_number} is ready for your review.`,
      link: `/dashboard/orders/${orderId}`,
    });

    await logAuditEvent({
      actorId: session.userId,
      actorRole: "admin",
      action: "proof.created",
      entityType: "proof",
      entityId: created.id,
      metadata: {
        orderId,
        version: nextVersion,
        hasFile: Boolean(previewStoragePath),
      },
    });

    const billing = (order.billing_details ?? {}) as {
      email?: string;
      fullName?: string;
    };
    if (billing.email) {
      await sendTransactionalEmail({
        to: billing.email,
        type: "proof_ready",
        customerName: billing.fullName || "Customer",
        orderNumber: order.order_number,
        details: `Proof v${nextVersion} is ready for your review. Please approve or request revisions in your dashboard.`,
      });
    }

    return NextResponse.json({ proof: created }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/orders/proofs]", err);
    return NextResponse.json({ error: "Failed to create proof" }, { status: 500 });
  }
}
