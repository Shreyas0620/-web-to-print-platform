import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCustomerSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, Badge } from "@/components/ui/primitives";
import { PaymentStatusBadge } from "@/components/ui/payment-status-badge";
import { formatMoney } from "@/lib/pricing/engine";
import { ProofActionsPanel } from "@/components/dashboard/proof-actions";
import { ReorderButton } from "@/components/dashboard/reorder-button";
import { PIPELINE_SEQUENCE } from "@/lib/orders/pipeline";

export const dynamic = "force-dynamic";

export default async function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireCustomerSession();
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select(
      `
      *,
      items:order_items(*),
      proofs(*),
      history:order_status_history(*)
    `
    )
    .eq("id", id)
    .eq("customer_id", session.userId)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  const proofs = ((order.proofs ?? []) as Array<{
    id: string;
    order_id: string;
    version_number: number;
    status: string;
    preview_storage_path: string | null;
    preview_data_url: string | null;
    admin_notes: string | null;
    created_at: string;
  }>).sort((a, b) => b.version_number - a.version_number);

  const items = (order.items ?? []) as Array<{
    id: string;
    product_name: string;
    division_name: string;
    quantity: number;
    configuration_snapshot: Record<string, unknown>;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/orders"
            className="text-xs font-semibold text-[#658B73] hover:underline"
          >
            ← Back to Orders
          </Link>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#101B19]">
            Order {order.order_number}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <PaymentStatusBadge status={order.payment_status} />
          <Badge tone="dark">{order.status}</Badge>
          <ReorderButton orderId={order.id} />
        </div>
      </div>

      {/* Pipeline Tracker */}
      <Card className="p-5">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {PIPELINE_SEQUENCE.map((stage) => {
            const currentIdx = PIPELINE_SEQUENCE.indexOf(order.status);
            const idx = PIPELINE_SEQUENCE.indexOf(stage);
            const active = idx <= currentIdx;
            return (
              <div
                key={stage}
                className={`rounded border p-2.5 text-center text-xs font-semibold ${
                  active
                    ? "border-[#17251F] bg-[#17251F] text-white"
                    : "border-[#E7E7E0] bg-[#F7F6F2] text-[#747A75]"
                }`}
              >
                {stage}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-[#101B19]">
            Versioned Proofs
          </h2>
          {proofs.map((p, idx) => (
            <ProofActionsPanel
              key={p.id}
              proof={p}
              orderNumber={order.order_number}
              defaultExpanded={idx === 0}
            />
          ))}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card className="p-5 space-y-3 text-xs">
            <h2 className="font-display text-base font-bold text-[#101B19]">
              Configuration & Pricing Snapshot
            </h2>
            {items.map((it) => (
              <div key={it.id} className="space-y-1 border-b border-[#E7E7E0] pb-3">
                <div className="font-semibold text-sm text-[#101B19]">
                  {it.product_name}
                </div>
                <div className="text-[#747A75]">
                  {it.division_name} · Qty: {it.quantity}
                </div>
                <div className="text-[#747A75]">
                  Dimensions: {String(it.configuration_snapshot?.widthMm ?? "")} ×{" "}
                  {String(it.configuration_snapshot?.heightMm ?? "")} mm
                </div>
              </div>
            ))}
            <div className="flex justify-between">
              <span className="text-[#747A75]">Subtotal</span>
              <span>{formatMoney(Number(order.subtotal))}</span>
            </div>
            <div className="flex justify-between text-[#658B73]">
              <span>Discount</span>
              <span>-{formatMoney(Number(order.discount_amount))}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#747A75]">Tax</span>
              <span>{formatMoney(Number(order.tax_amount))}</span>
            </div>
            <div className="flex justify-between border-t border-[#E7E7E0] pt-2 font-display text-base font-bold text-[#101B19]">
              <span>Total Paid / Payable</span>
              <span>{formatMoney(Number(order.total_amount))}</span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
