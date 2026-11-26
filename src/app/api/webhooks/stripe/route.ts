import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripeClient } from "@/lib/payments/provider";
import { sendTransactionalEmail } from "@/lib/email/resend";
import { logAuditEvent } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    const stripe = getStripeClient();
    const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET;

    if (!stripe || !webhookSecret) {
      return NextResponse.json(
        { error: "Stripe webhook secret not configured" },
        { status: 503 }
      );
    }

    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    const rawBody = await req.text();
    let event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err) {
      console.error("[webhook/stripe] signature verification failed:", err);
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const admin = createAdminClient();

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const orderId = session.metadata?.order_id || session.client_reference_id;
      if (!orderId) {
        return NextResponse.json({ received: true });
      }

      // Idempotency check: skip if already paid
      const { data: existingPayment } = await admin
        .from("payments")
        .select("id, status")
        .eq("provider_session_id", session.id)
        .maybeSingle();

      if (existingPayment?.status === "paid") {
        return NextResponse.json({ received: true, idempotent: true });
      }

      await admin
        .from("payments")
        .update({
          status: "paid",
          provider_payment_intent_id:
            typeof session.payment_intent === "string" ? session.payment_intent : null,
          webhook_payload: event as unknown as Record<string, unknown>,
          paid_at: new Date().toISOString(),
        })
        .eq("order_id", orderId);

      const { data: order } = await admin
        .from("orders")
        .update({ payment_status: "paid", status: "PROOF" })
        .eq("id", orderId)
        .select("id, order_number, customer_id, billing_details")
        .single();

      if (order) {
        await admin.from("order_status_history").insert({
          order_id: order.id,
          from_status: "ORDER",
          to_status: "PROOF",
          note: "Payment confirmed via Stripe webhook",
        });

        await logAuditEvent({
          actorId: order.customer_id,
          actorRole: "system",
          action: "payment.confirmed",
          entityType: "order",
          entityId: order.id,
          metadata: { provider: "stripe", sessionId: session.id },
        });

        const billing = (order.billing_details ?? {}) as {
          email?: string;
          fullName?: string;
        };
        if (billing.email) {
          await sendTransactionalEmail({
            to: billing.email,
            type: "payment_confirmation",
            customerName: billing.fullName || "Customer",
            orderNumber: order.order_number,
            details: "Your payment is confirmed and your proof is ready for review.",
          });
        }
      }
    } else if (
      event.type === "checkout.session.expired" ||
      event.type === "payment_intent.payment_failed"
    ) {
      const obj = event.data.object as { id?: string; metadata?: { order_id?: string } };
      const orderId = obj.metadata?.order_id;
      if (orderId) {
        await admin
          .from("payments")
          .update({ status: "failed" })
          .eq("order_id", orderId);
        await admin
          .from("orders")
          .update({ payment_status: "failed" })
          .eq("id", orderId);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[webhook/stripe]", err);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
