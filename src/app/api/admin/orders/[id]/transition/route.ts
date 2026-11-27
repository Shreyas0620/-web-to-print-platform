import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { orderTransitionSchema } from "@/lib/validation/schemas";
import { validateOrderTransition } from "@/lib/orders/pipeline";
import { sendTransactionalEmail } from "@/lib/email/resend";
import type { OrderStatus, PaymentStatus, ProofStatus } from "@/types/domain";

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
    const parsed = orderTransitionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid status transition payload" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select("*, proofs(status, version_number)")
      .eq("id", orderId)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const proofs = (order.proofs ?? []) as Array<{
      status: ProofStatus;
      version_number: number;
    }>;
    const latestProof = proofs.sort(
      (a, b) => b.version_number - a.version_number
    )[0];

    const check = validateOrderTransition({
      fromStatus: order.status as OrderStatus,
      toStatus: parsed.data.toStatus as OrderStatus,
      paymentStatus: order.payment_status as PaymentStatus,
      latestProofStatus: latestProof ? latestProof.status : null,
    });

    if (!check.allowed) {
      return NextResponse.json({ error: check.reason }, { status: 409 });
    }

    await admin
      .from("orders")
      .update({ status: parsed.data.toStatus })
      .eq("id", orderId);

    await admin.from("order_status_history").insert({
      order_id: orderId,
      from_status: order.status,
      to_status: parsed.data.toStatus,
      changed_by: session.userId,
      note: parsed.data.note ?? null,
    });

    await admin.from("notifications").insert({
      user_id: order.customer_id,
      type: "order_status",
      title: `Order ${order.order_number} Updated`,
      message: `Your order has moved to ${parsed.data.toStatus}.`,
      link: `/dashboard/orders/${orderId}`,
    });

    await logAuditEvent({
      actorId: session.userId,
      actorRole: "admin",
      action: "order.status_changed",
      entityType: "order",
      entityId: orderId,
      metadata: { from: order.status, to: parsed.data.toStatus },
    });

    const billing = (order.billing_details ?? {}) as {
      email?: string;
      fullName?: string;
    };
    if (
      billing.email &&
      (parsed.data.toStatus === "PRODUCTION" ||
        parsed.data.toStatus === "COMPLETED")
    ) {
      await sendTransactionalEmail({
        to: billing.email,
        type:
          parsed.data.toStatus === "PRODUCTION"
            ? "production_started"
            : "order_completed",
        customerName: billing.fullName || "Customer",
        orderNumber: order.order_number,
        details:
          parsed.data.toStatus === "PRODUCTION"
            ? "Your approved order has entered our print production floor."
            : "Your order has been completed and is ready for dispatch.",
      });
    }

    return NextResponse.json({ status: parsed.data.toStatus });
  } catch (err) {
    console.error("[api/admin/orders/transition]", err);
    return NextResponse.json({ error: "Transition failed" }, { status: 500 });
  }
}
