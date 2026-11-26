import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendTransactionalEmail } from "@/lib/email/resend";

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

    const body = await req.json();
    const adminNotes = typeof body.adminNotes === "string" ? body.adminNotes : "";
    const previewDataUrl =
      typeof body.previewDataUrl === "string" ? body.previewDataUrl : null;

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

    // Supersede any prior proofs so only the newest version is active
    await admin
      .from("proofs")
      .update({ status: "superseded" })
      .eq("order_id", orderId)
      .in("status", ["pending_review", "revision_requested", "approved"]);

    const artworkHash = crypto
      .createHash("sha256")
      .update(`${orderId}-v${nextVersion}-${Date.now()}`)
      .digest("hex");

    const { data: created, error } = await admin
      .from("proofs")
      .insert({
        order_id: orderId,
        customer_id: order.customer_id,
        version_number: nextVersion,
        status: "pending_review",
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

    await logAuditEvent({
      actorId: session.userId,
      actorRole: "admin",
      action: "proof.created",
      entityType: "proof",
      entityId: created.id,
      metadata: { orderId, version: nextVersion },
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
