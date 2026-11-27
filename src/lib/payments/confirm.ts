import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/auth/session";
import { sendTransactionalEmail } from "@/lib/email/resend";

export interface ConfirmPaymentParams {
  orderId: string;
  sessionId?: string | null;
  paymentIntentId?: string | null;
  provider: string;
  webhookPayload?: Record<string, unknown> | null;
  actorId?: string | null;
  note?: string;
}

export async function confirmOrderPayment(
  params: ConfirmPaymentParams
): Promise<{ confirmed: boolean; alreadyPaid: boolean }> {
  const admin = createAdminClient();

  // Idempotency check: inspect existing payment for this order or session
  const { data: existingPayment, error: lookupErr } = await admin
    .from("payments")
    .select("id, status, provider_session_id")
    .eq("order_id", params.orderId)
    .maybeSingle();

  if (lookupErr) {
    throw new Error(`Payment lookup failed: ${lookupErr.message}`);
  }

  if (existingPayment?.status === "paid") {
    return { confirmed: true, alreadyPaid: true };
  }

  const nowIso = new Date().toISOString();

  const { error: payUpdateErr } = await admin
    .from("payments")
    .update({
      status: "paid",
      provider: params.provider,
      provider_session_id:
        params.sessionId ?? existingPayment?.provider_session_id ?? null,
      provider_payment_intent_id: params.paymentIntentId ?? null,
      webhook_payload: params.webhookPayload ?? null,
      paid_at: nowIso,
    })
    .eq("order_id", params.orderId);

  if (payUpdateErr) {
    throw new Error(`Failed to update payment status: ${payUpdateErr.message}`);
  }

  const { data: currentOrder } = await admin
    .from("orders")
    .select("id, order_number, status, customer_id, billing_details")
    .eq("id", params.orderId)
    .single();

  const nextStatus =
    currentOrder?.status === "ORDER" || currentOrder?.status === "QUOTE"
      ? "PROOF"
      : currentOrder?.status ?? "PROOF";

  const { data: updatedOrder, error: orderUpdateErr } = await admin
    .from("orders")
    .update({
      payment_status: "paid",
      status: nextStatus,
    })
    .eq("id", params.orderId)
    .select("id, order_number, customer_id, billing_details")
    .single();

  if (orderUpdateErr || !updatedOrder) {
    throw new Error(
      `Failed to update order payment_status: ${orderUpdateErr?.message}`
    );
  }

  if (currentOrder && currentOrder.status !== nextStatus) {
    await admin.from("order_status_history").insert({
      order_id: updatedOrder.id,
      from_status: currentOrder.status,
      to_status: nextStatus,
      changed_by: params.actorId ?? null,
      note: params.note || `Payment confirmed (${params.provider})`,
    });
  }

  await admin.from("notifications").insert({
    user_id: updatedOrder.customer_id,
    type: "payment_confirmed",
    title: `Payment Confirmed (${updatedOrder.order_number})`,
    message: "Your payment is confirmed and Proof v1 is ready for review.",
    link: `/dashboard/orders/${updatedOrder.id}`,
  });

  await logAuditEvent({
    actorId: params.actorId ?? updatedOrder.customer_id,
    actorRole: params.actorId ? "customer" : "system",
    action: "payment.confirmed",
    entityType: "order",
    entityId: updatedOrder.id,
    metadata: {
      provider: params.provider,
      sessionId: params.sessionId,
      paymentIntentId: params.paymentIntentId,
    },
  });

  const billing = (updatedOrder.billing_details ?? {}) as {
    email?: string;
    fullName?: string;
  };
  if (billing.email) {
    await sendTransactionalEmail({
      to: billing.email,
      type: "payment_confirmation",
      customerName: billing.fullName || "Customer",
      orderNumber: updatedOrder.order_number,
      details:
        "Your payment is confirmed and your proof is ready for review in your dashboard.",
    });
  }

  return { confirmed: true, alreadyPaid: false };
}

export async function markOrderPaymentFailed(params: {
  orderId?: string | null;
  sessionId?: string | null;
  paymentIntentId?: string | null;
  reason?: string;
}): Promise<{ updated: boolean }> {
  const admin = createAdminClient();

  let targetOrderId = params.orderId ?? null;
  if (!targetOrderId && params.sessionId) {
    const { data: bySession } = await admin
      .from("payments")
      .select("order_id, status")
      .eq("provider_session_id", params.sessionId)
      .maybeSingle();
    if (bySession?.status === "paid") return { updated: false };
    targetOrderId = bySession?.order_id ?? null;
  }
  if (!targetOrderId && params.paymentIntentId) {
    const { data: byIntent } = await admin
      .from("payments")
      .select("order_id, status")
      .eq("provider_payment_intent_id", params.paymentIntentId)
      .maybeSingle();
    if (byIntent?.status === "paid") return { updated: false };
    targetOrderId = byIntent?.order_id ?? null;
  }

  if (!targetOrderId) return { updated: false };

  const { data: existing } = await admin
    .from("payments")
    .select("status")
    .eq("order_id", targetOrderId)
    .maybeSingle();

  // Never downgrade an already-paid order
  if (existing?.status === "paid") {
    return { updated: false };
  }

  await admin
    .from("payments")
    .update({ status: "failed" })
    .eq("order_id", targetOrderId);

  await admin
    .from("orders")
    .update({ payment_status: "failed" })
    .eq("id", targetOrderId);

  await logAuditEvent({
    actorRole: "system",
    action: "payment.failed",
    entityType: "order",
    entityId: targetOrderId,
    metadata: { reason: params.reason ?? "Payment failed" },
  });

  return { updated: true };
}
