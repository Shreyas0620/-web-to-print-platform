import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { Card, Badge } from "@/components/ui/primitives";
import { CheckCircle2 } from "lucide-react";

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; dev_test?: string }>;
}) {
  const { order, dev_test } = await searchParams;
  const session = await getAuthenticatedSession();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main className="flex-1 mx-auto flex w-full max-w-2xl items-center px-4 py-16 sm:px-6">
        <Card className="w-full p-8 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#658B73]/15 text-[#658B73]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          {dev_test === "true" && (
            <Badge tone="copper">Development Test Order</Badge>
          )}
          <h1 className="font-display text-3xl font-bold text-[#101B19]">
            Order Received
          </h1>
          {order && (
            <p className="text-sm font-semibold text-[#17251F]">
              Order Number: <span className="font-mono">{order}</span>
            </p>
          )}
          <p className="text-sm leading-relaxed text-[#747A75]">
            Your order has been recorded. Payment confirmation is finalized via
            our verified payment webhook, and Proof v1 is now available for
            review in your customer dashboard.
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
