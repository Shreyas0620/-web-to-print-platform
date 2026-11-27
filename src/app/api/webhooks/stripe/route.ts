import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getStripeClient } from "@/lib/payments/provider";
import {
  confirmOrderPayment,
  markOrderPaymentFailed,
} from "@/lib/payments/confirm";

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

    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const session = event.data.object;
      const orderId = session.metadata?.order_id || session.client_reference_id;
      if (!orderId) {
        return NextResponse.json({ received: true });
      }

      if (
        event.type === "checkout.session.completed" &&
        session.payment_status !== "paid"
      ) {
        // Async payment methods settle via async_payment_succeeded
        return NextResponse.json({ received: true, awaitingSettlement: true });
      }

      const result = await confirmOrderPayment({
        orderId,
        sessionId: session.id,
        paymentIntentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : null,
        provider: "stripe",
        webhookPayload: event as unknown as Record<string, unknown>,
        note: "Payment confirmed via Stripe webhook",
      });

      revalidatePath("/dashboard/orders");
      revalidatePath("/admin/orders");

      return NextResponse.json({
        received: true,
        idempotent: result.alreadyPaid,
      });
    }

    if (
      event.type === "checkout.session.expired" ||
      event.type === "checkout.session.async_payment_failed"
    ) {
      const session = event.data.object;
      await markOrderPaymentFailed({
        orderId: session.metadata?.order_id || session.client_reference_id,
        sessionId: session.id,
        reason: event.type,
      });
      revalidatePath("/dashboard/orders");
      revalidatePath("/admin/orders");
    } else if (event.type === "payment_intent.payment_failed") {
      const intent = event.data.object;
      await markOrderPaymentFailed({
        orderId: intent.metadata?.order_id,
        paymentIntentId: intent.id,
        reason: intent.last_payment_error?.message || "payment_intent.payment_failed",
      });
      revalidatePath("/dashboard/orders");
      revalidatePath("/admin/orders");
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[webhook/stripe]", err);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
