import Link from "next/link";
import { requireCustomerSession } from "@/lib/auth/session";
import { formatDashboardGreeting } from "@/lib/auth/greeting";
import { createClient } from "@/lib/supabase/server";
import { Card, Badge } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/pricing/engine";
import { ReorderButton } from "@/components/dashboard/reorder-button";

export default async function CustomerDashboardPage() {
  const session = await requireCustomerSession();
  const supabase = await createClient();

  const [{ data: orders }, { data: proofs }, { data: designs }] =
    await Promise.all([
      supabase
        .from("orders")
        .select("id, order_number, status, payment_status, total_amount, created_at, items:order_items(product_name)")
        .eq("customer_id", session.userId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
      supabase
        .from("proofs")
        .select("id, status")
        .eq("customer_id", session.userId)
        .eq("status", "pending_review"),
      supabase
        .from("designs")
        .select("id")
        .eq("customer_id", session.userId)
        .is("deleted_at", null),
    ]);

  const orderList = orders ?? [];
  const activeOrders = orderList.filter(
    (o) => o.status !== "COMPLETED" && o.status !== "CANCELLED"
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#101B19]">
          {formatDashboardGreeting(session.fullName, session.isFirstSession)}
        </h1>
        <p className="text-sm text-[#747A75]">
          Manage your active print jobs, approve proofs, and reorder saved
          artwork.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <span className="text-xs font-semibold uppercase text-[#747A75]">
            Total Orders
          </span>
          <p className="mt-2 font-display text-3xl font-bold text-[#101B19]">
            {orderList.length}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs font-semibold uppercase text-[#747A75]">
            Active Orders
          </span>
          <p className="mt-2 font-display text-3xl font-bold text-[#658B73]">
            {activeOrders.length}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs font-semibold uppercase text-[#747A75]">
            Pending Proofs
          </span>
          <p className="mt-2 font-display text-3xl font-bold text-[#C78952]">
            {proofs?.length ?? 0}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs font-semibold uppercase text-[#747A75]">
            Saved Designs
          </span>
          <p className="mt-2 font-display text-3xl font-bold text-[#101B19]">
            {designs?.length ?? 0}
          </p>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card className="p-6">
        <div className="flex items-center justify-between border-b border-[#E7E7E0] pb-4">
          <h2 className="font-display text-lg font-bold text-[#101B19]">
            Recent Orders
          </h2>
          <Link
            href="/dashboard/orders"
            className="text-xs font-semibold text-[#658B73] hover:underline"
          >
            View all →
          </Link>
        </div>

        {orderList.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#747A75]">
            You haven&apos;t placed an order yet.{" "}
            <Link href="/products" className="font-semibold text-[#17251F] underline">
              Explore products
            </Link>
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E7E0] text-xs uppercase text-[#747A75]">
                  <th className="py-2">Order</th>
                  <th className="py-2">Product</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Total</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orderList.slice(0, 5).map((o) => {
                  const firstItem = (o.items as Array<{ product_name: string }>)?.[0];
                  return (
                    <tr key={o.id} className="border-b border-[#E7E7E0]/60">
                      <td className="py-3 font-mono text-xs font-semibold">
                        {o.order_number}
                      </td>
                      <td className="py-3">{firstItem?.product_name || "Custom Print"}</td>
                      <td className="py-3">
                        <Badge tone="sage">{o.status}</Badge>
                      </td>
                      <td className="py-3 font-semibold">
                        {formatMoney(Number(o.total_amount))}
                      </td>
                      <td className="py-3 text-right flex justify-end gap-2">
                        <Link
                          href={`/dashboard/orders/${o.id}`}
                          className="rounded border border-[#E7E7E0] px-2.5 py-1 text-xs font-medium hover:border-[#17251F]"
                        >
                          Details
                        </Link>
                        <ReorderButton orderId={o.id} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
