import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { proofDecisionSchema } from "@/lib/validation/schemas";
import { sendTransactionalEmail } from "@/lib/email/resend";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; proofId: string }> }
) {
  try {
    const { id: orderId, proofId } = await params;
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = proofDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid proof decision", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: proof } = await admin
      .from("proofs")
      .select("*, order:orders(id, order_number, customer_id, billing_details)")
      .eq("id", proofId)
      .eq("order_id", orderId)
      .maybeSingle();

    if (!proof || proof.customer_id !== session.userId) {
      return NextResponse.json({ error: "Proof not found" }, { status: 404 });
    }

    if (proof.status === "superseded") {
      return NextResponse.json(
        { error: "This proof version has been superseded by a newer version." },
        { status: 409 }
      );
    }

    const { decision, comment } = parsed.data;
    if (decision === "revision_requested" && (!comment || comment.length < 3)) {
      return NextResponse.json(
        { error: "Please provide revision comments when requesting changes." },
        { status: 400 }
      );
    }

    await admin
      .from("proofs")
      .update({ status: decision })
      .eq("id", proof.id);

    // Immutable approval history record
    await admin.from("proof_approvals").insert({
      proof_id: proof.id,
      order_id: orderId,
      customer_id: session.userId,
      version_number: proof.version_number,
      decision,
      artwork_hash: proof.artwork_hash,
      comment: comment ?? null,
    });

    if (decision === "revision_requested" && comment) {
      await admin.from("proof_revision_requests").insert({
        proof_id: proof.id,
        order_id: orderId,
        customer_id: session.userId,
        comment,
      });

      const { data: adminRoles } = await admin
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");

      if (adminRoles && adminRoles.length > 0) {
        await admin.from("notifications").insert(
          adminRoles.map((r) => ({
            user_id: r.user_id,
            type: "revision_requested",
            title: `Revision Requested (${proof.order?.order_number ?? "Order"})`,
            message: `Proof v${proof.version_number}: "${comment.slice(0, 120)}"`,
            link: `/admin/orders/${orderId}`,
          }))
        );
      }
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: "customer",
      action: `proof.${decision}`,
      entityType: "proof",
      entityId: proof.id,
      metadata: { orderId, version: proof.version_number },
    });

    const billing = (proof.order?.billing_details ?? {}) as {
      email?: string;
      fullName?: string;
    };
    if (billing.email) {
      await sendTransactionalEmail({
        to: billing.email,
        type: decision === "approved" ? "proof_approved" : "revision_requested",
        customerName: billing.fullName || session.fullName,
        orderNumber: proof.order?.order_number,
        details:
          decision === "approved"
            ? `Proof v${proof.version_number} has been approved. Production files are now unlocked for our print team.`
            : `Revision requested for Proof v${proof.version_number}: "${comment}"`,
      });
    }

    return NextResponse.json({ status: decision, proofId: proof.id });
  } catch (err) {
    console.error("[api/orders/proofs/decision]", err);
    return NextResponse.json({ error: "Failed to record proof decision" }, { status: 500 });
  }
}
