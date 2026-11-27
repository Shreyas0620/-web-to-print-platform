import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { getStripeClient } from "@/lib/payments/provider";
import { confirmOrderPayment } from "@/lib/payments/confirm";
import { Card, Badge } from "@/components/ui/primitives";
import { CheckCircle2, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    order?: string;
    session_id?: string;
    dev_test?: string;
  }>;
}) {
  const { order, session_id, dev_test } = await searchParams;
  const session = await getAuthenticatedSession();

  let verifiedPaid = dev_test === "true";

  // Server-side verification with Stripe API when returning with a real cs_... session_id
  if (session_id && session_id.startsWith("cs_")) {
    const stripe = getStripeClient();
    if (stripe) {
      try {
        const checkoutSession = await stripe.checkout.sessions.retrieve(session_id);
        const orderId =
          checkoutSession.metadata?.order_id ||
          checkoutSession.client_reference_id;
        if (checkoutSession.payment_status === "paid" && orderId) {
          await confirmOrderPayment({
            orderId,
            sessionId: checkoutSession.id,
            paymentIntentId:
              typeof checkoutSession.payment_intent === "string"
                ? checkoutSession.payment_intent
                : null,
            provider: "stripe",
            note: "Payment verified via Stripe Checkout session retrieval",
          });
          verifiedPaid = true;
        }
      } catch (err) {
        console.error("[order-success] Stripe retrieve failed:", err);
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader
        isAuthenticated={Boolean(session)}
        isAdmin={Boolean(session?.isAdmin)}
      />
      <main className="flex-1 mx-auto flex w-full max-w-2xl items-center px-4 py-16 sm:px-6">
        <Card className="w-full p-8 text-center space-y-5">
          <div
            className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
              verifiedPaid
                ? "bg-emerald-50 text-emerald-700"
                : "bg-[#C78952]/15 text-[#7a4b21]"
            }`}
          >
            {verifiedPaid ? (
              <CheckCircle2 className="h-6 w-6" />
            ) : (
              <Clock className="h-6 w-6" />
            )}
          </div>
          {dev_test === "true" && (
            <Badge tone="copper">Development Test Order</Badge>
          )}
          <h1 className="font-display text-3xl font-bold text-[#101B19]">
            {verifiedPaid ? "Payment Confirmed & Order Received" : "Order Received"}
          </h1>
          {order && (
            <p className="text-sm font-semibold text-[#17251F]">
              Order Number: <span className="font-mono">{order}</span>
            </p>
          )}
          <p className="text-sm leading-relaxed text-[#747A75]">
            {verifiedPaid
              ? "Your payment has been verified on the server and Proof v1 is now available for review in your customer dashboard."
              : "Your order has been recorded. Payment confirmation is finalized via our verified payment webhook, and Proof v1 is available in your dashboard."}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/dashboard/orders"
              className="inline-flex h-10 items-center justify-center rounded-md bg-[#17251F] px-5 text-sm font-semibold text-white"
            >
              View My Orders
            </Link>
            <Link
              href="/dashboard/proofs"
              className="inline-flex h-10 items-center justify-center rounded-md border border-[#E7E7E0] bg-white px-5 text-sm font-semibold text-[#17251F]"
            >
              Review Proofs
            </Link>
          </div>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
