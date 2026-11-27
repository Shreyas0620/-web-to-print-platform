import Link from "next/link";
import { requireCustomerSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, Badge } from "@/components/ui/primitives";
import { PaymentStatusBadge } from "@/components/ui/payment-status-badge";
import { formatMoney } from "@/lib/pricing/engine";
import { ReorderButton } from "@/components/dashboard/reorder-button";

export const dynamic = "force-dynamic";

export default async function CustomerOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = 15;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const session = await requireCustomerSession();
  const supabase = await createClient();

  const { data: orders, count } = await supabase
    .from("orders")
    .select(
      "id, order_number, status, payment_status, total_amount, created_at, items:order_items(product_name, quantity)",
      { count: "exact" }
    )
    .eq("customer_id", session.userId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .range(from, to);

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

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
                      <PaymentStatusBadge status={o.payment_status} />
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
        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-[#E7E7E0] pt-4 text-xs text-[#747A75]">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link
                  href={`/dashboard/orders?page=${page - 1}`}
                  className="rounded border border-[#E7E7E0] px-3 py-1 font-semibold text-[#17251F]"
                >
                  Previous
                </Link>
              )}
              {page < totalPages && (
                <Link
                  href={`/dashboard/orders?page=${page + 1}`}
                  className="rounded border border-[#E7E7E0] px-3 py-1 font-semibold text-[#17251F]"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
