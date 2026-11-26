import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge, Button, Input } from "@/components/ui/primitives";
import { PIPELINE_SEQUENCE } from "@/lib/orders/pipeline";

export const dynamic = "force-dynamic";

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; email?: string }>;
}) {
  const { order: orderNumber, email } = await searchParams;
  const session = await getAuthenticatedSession();

  let trackedOrder: {
    id: string;
    order_number: string;
    status: string;
    payment_status: string;
    created_at: string;
    total_amount: number;
  } | null = null;
  let lookupError = "";

  if (orderNumber) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from("orders")
        .select("id, order_number, status, payment_status, created_at, total_amount, customer_id, billing_details")
        .eq("order_number", orderNumber.trim())
        .is("deleted_at", null)
        .maybeSingle();

      if (!data) {
        lookupError = "No matching order found.";
      } else {
        const billingEmail = String(
          (data.billing_details as { email?: string })?.email ?? ""
        ).toLowerCase();
        const isOwner = session && (session.userId === data.customer_id || session.isAdmin);
        const emailMatches = email && billingEmail && email.trim().toLowerCase() === billingEmail;

        if (isOwner || emailMatches) {
          trackedOrder = data;
        } else {
          lookupError =
            "Please sign in as the order owner or enter the matching billing email to view order status.";
        }
      }
    } catch {
      lookupError = "Order lookup unavailable.";
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold text-[#101B19]">
          Track Your Order
        </h1>
        <p className="mt-2 text-sm text-[#747A75]">
          Enter your order number and billing email (or sign in) to check live
          production pipeline status.
        </p>

        <Card className="mt-6 p-6">
          <form method="GET" className="grid gap-4 sm:grid-cols-3">
            <Input
              name="order"
              placeholder="e.g. DH-123456-AB"
              defaultValue={orderNumber || ""}
              required
            />
            <Input
              name="email"
              type="email"
              placeholder="Billing email (if signed out)"
              defaultValue={email || ""}
            />
            <Button type="submit">Check Status</Button>
          </form>

          {lookupError && (
            <p className="mt-4 text-xs text-red-700">{lookupError}</p>
          )}

          {trackedOrder && (
            <div className="mt-6 border-t border-[#E7E7E0] pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#747A75]">Order Number</span>
                  <h2 className="font-display text-xl font-bold text-[#101B19]">
                    {trackedOrder.order_number}
                  </h2>
                </div>
                <Badge tone="sage">{trackedOrder.status}</Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {PIPELINE_SEQUENCE.map((stage) => {
                  const activeIdx = PIPELINE_SEQUENCE.indexOf(
                    trackedOrder.status as (typeof PIPELINE_SEQUENCE)[number]
                  );
                  const stageIdx = PIPELINE_SEQUENCE.indexOf(stage);
                  const done = stageIdx <= activeIdx;
                  return (
                    <div
                      key={stage}
                      className={`rounded border p-2 text-center text-[10px] font-semibold ${
                        done
                          ? "border-[#17251F] bg-[#17251F] text-white"
                          : "border-[#E7E7E0] bg-[#F7F6F2] text-[#747A75]"
                      }`}
                    >
                      {stage}
                    </div>
                  );
                })}
              </div>

              {session && (
                <Link
                  href={`/dashboard/orders/${trackedOrder.id}`}
                  className="inline-block text-xs font-semibold text-[#658B73] hover:underline"
                >
                  Open full order & proof details →
                </Link>
              )}
            </div>
          )}
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
