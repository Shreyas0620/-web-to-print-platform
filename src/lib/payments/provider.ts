import Stripe from "stripe";

export function getStripeClient(): Stripe | null {
  const key = process.env.PAYMENT_PROVIDER_SECRET;
  if (!key || key.includes("your_stripe_secret_key")) {
    return null;
  }
  return new Stripe(key);
}

export function isDevTestPaymentAllowed(): boolean {
  return process.env.ALLOW_DEV_TEST_PAYMENT === "true";
}

export interface CreateCheckoutSessionParams {
  orderId: string;
  orderNumber: string;
  customerEmail: string;
  productName: string;
  totalAmount: number;
  currency: string;
  appUrl: string;
  preferredMethod?: "stripe" | "dev_test";
}

export async function createPaymentCheckoutSession(
  params: CreateCheckoutSessionParams
): Promise<{
  mode: "stripe" | "dev_test";
  sessionId: string;
  checkoutUrl: string;
}> {
  // Honor explicit dev_test selection when enabled in environment
  if (params.preferredMethod === "dev_test" && isDevTestPaymentAllowed()) {
    const devSessionId = `dev_test_${params.orderId}`;
    return {
      mode: "dev_test",
      sessionId: devSessionId,
      checkoutUrl: `${params.appUrl}/order-success?order=${encodeURIComponent(
        params.orderNumber
      )}&session_id=${encodeURIComponent(devSessionId)}&dev_test=true`,
    };
  }

  const stripe = getStripeClient();

  if (stripe && params.preferredMethod !== "dev_test") {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: params.customerEmail,
      client_reference_id: params.orderId,
      metadata: {
        order_id: params.orderId,
        order_number: params.orderNumber,
      },
      payment_intent_data: {
        metadata: {
          order_id: params.orderId,
          order_number: params.orderNumber,
        },
      },
      line_items: [
        {
          price_data: {
            currency: params.currency.toLowerCase(),
            product_data: {
              name: `${params.productName} (${params.orderNumber})`,
            },
            unit_amount: Math.round(params.totalAmount * 100),
          },
          quantity: 1,
        },
      ],
      success_url: `${params.appUrl}/order-success?order=${encodeURIComponent(
        params.orderNumber
      )}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${params.appUrl}/checkout?cancelled=true&order=${encodeURIComponent(
        params.orderNumber
      )}`,
    });

    if (!session.url) {
      throw new Error("Stripe Checkout session did not return a redirect URL.");
    }

    return {
      mode: "stripe",
      sessionId: session.id,
      checkoutUrl: session.url,
    };
  }

  if (isDevTestPaymentAllowed()) {
    const devSessionId = `dev_test_${params.orderId}`;
    return {
      mode: "dev_test",
      sessionId: devSessionId,
      checkoutUrl: `${params.appUrl}/order-success?order=${encodeURIComponent(
        params.orderNumber
      )}&session_id=${encodeURIComponent(devSessionId)}&dev_test=true`,
    };
  }

  throw new Error(
    "Payment provider credentials are not configured. Set PAYMENT_PROVIDER_SECRET (Stripe test key) or enable ALLOW_DEV_TEST_PAYMENT=true for local development."
  );
}
