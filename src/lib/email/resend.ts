import { Resend } from "resend";

export type EmailTemplateType =
  | "registration_confirmation"
  | "order_confirmation"
  | "payment_confirmation"
  | "artwork_received"
  | "proof_ready"
  | "proof_approved"
  | "revision_requested"
  | "production_started"
  | "order_completed"
  | "invoice_available";

interface SendNotificationEmailParams {
  to: string;
  type: EmailTemplateType;
  customerName: string;
  orderNumber?: string;
  details?: string;
  ctaUrl?: string;
}

const SUBJECT_MAP: Record<EmailTemplateType, string> = {
  registration_confirmation: "Welcome to Digital Heroes",
  order_confirmation: "Order Received — Digital Heroes",
  payment_confirmation: "Payment Confirmed — Digital Heroes",
  artwork_received: "Artwork Received — Digital Heroes",
  proof_ready: "Your Print Proof is Ready for Review",
  proof_approved: "Proof Approved — Entering Production",
  revision_requested: "Proof Revision Requested",
  production_started: "Your Order is Now in Production",
  order_completed: "Your Digital Heroes Order is Complete",
  invoice_available: "Your Tax Invoice is Available",
};

function buildEmailHtml(params: SendNotificationEmailParams): string {
  const heading = SUBJECT_MAP[params.type];
  const orderLine = params.orderNumber
    ? `<p style="margin:0 0 12px;color:#17251F;font-weight:600;">Order Reference: ${params.orderNumber}</p>`
    : "";
  const cta = params.ctaUrl
    ? `<p style="margin:24px 0 0;"><a href="${params.ctaUrl}" style="display:inline-block;background:#17251F;color:#F7F6F2;padding:12px 20px;text-decoration:none;font-weight:600;border-radius:6px;">Open in Digital Heroes</a></p>`
    : "";

  return `
  <div style="background:#F7F6F2;padding:32px 16px;font-family:Inter,Arial,sans-serif;color:#17251F;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E7E7E0;border-radius:8px;padding:32px;">
      <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#658B73;font-weight:700;margin-bottom:8px;">
        DIGITAL HEROES · WEB-TO-PRINT
      </div>
      <h1 style="margin:0 0 16px;font-size:22px;color:#101B19;">${heading}</h1>
      <p style="margin:0 0 16px;line-height:1.6;color:#17251F;">Hi ${params.customerName || "there"},</p>
      ${orderLine}
      <p style="margin:0 0 16px;line-height:1.6;color:#747A75;">${params.details || "Your account and order status have been updated."}</p>
      ${cta}
      <hr style="border:none;border-top:1px solid #E7E7E0;margin:28px 0 16px;" />
      <p style="margin:0;font-size:12px;color:#747A75;">Digital Heroes Precision Print & Fabrication</p>
    </div>
  </div>`;
}

/**
 * Non-blocking transactional email sender via Resend.
 * Email failures are logged and never roll back confirmed orders/payments.
 */
export async function sendTransactionalEmail(
  params: SendNotificationEmailParams
): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.includes("your_resend_api_key")) {
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }

  const from = process.env.RESEND_FROM_EMAIL;
  if (!from) {
    return { sent: false, error: "RESEND_FROM_EMAIL not configured" };
  }

  try {
    const resend = new Resend(apiKey);
    const subject = params.orderNumber
      ? `${SUBJECT_MAP[params.type]} (${params.orderNumber})`
      : SUBJECT_MAP[params.type];

    const { error } = await resend.emails.send({
      from,
      to: params.to,
      subject,
      html: buildEmailHtml(params),
    });

    if (error) {
      console.error("[resend] send failed:", error);
      return { sent: false, error: error.message };
    }
    return { sent: true };
  } catch (err) {
    console.error("[resend] unexpected error:", err);
    return { sent: false, error: String(err) };
  }
}
