import Link from "next/link";
import { requireCustomerSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, Badge } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/pricing/engine";
import { ReorderButton } from "@/components/dashboard/reorder-button";

export default async function CustomerOrdersPage() {
  const session = await requireCustomerSession();
  const supabase = await createClient();

  const { data: orders } = await supabase
    .from("orders")
    .select("*, items:order_items(product_name, quantity)")
    .eq("customer_id", session.userId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Order History
      </h1>
      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E7E0] text-xs uppercase text-[#747A75]">
                <th className="py-2">Order #</th>
                <th className="py-2">Product</th>
                <th className="py-2">Date</th>
                <th className="py-2">Payment</th>
                <th className="py-2">Pipeline</th>
                <th className="py-2">Amount</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(orders ?? []).map((o) => {
                const firstItem = (
                  o.items as Array<{ product_name: string; quantity: number }>
                )?.[0];
                return (
                  <tr key={o.id} className="border-b border-[#E7E7E0]/60">
                    <td className="py-3 font-mono text-xs font-semibold">
                      {o.order_number}
                    </td>
                    <td className="py-3">
                      {firstItem?.product_name} ({firstItem?.quantity ?? 0})
                    </td>
                    <td className="py-3 text-xs text-[#747A75]">
                      {new Date(o.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3">
                      <Badge
                        tone={o.payment_status === "paid" ? "sage" : "copper"}
                      >
                        {o.payment_status}
                      </Badge>
                    </td>
                    <td className="py-3">
                      <Badge tone="dark">{o.status}</Badge>
                    </td>
                    <td className="py-3 font-semibold">
                      {formatMoney(Number(o.total_amount))}
                    </td>
                    <td className="py-3 text-right flex justify-end gap-2">
                      <Link
                        href={`/dashboard/orders/${o.id}`}
                        className="rounded border border-[#E7E7E0] px-2.5 py-1 text-xs font-medium hover:border-[#17251F]"
                      >
                        View
                      </Link>
                      <ReorderButton orderId={o.id} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {(orders ?? []).length === 0 && (
            <p className="py-8 text-center text-sm text-[#747A75]">
              No orders found.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
