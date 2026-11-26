import Link from "next/link";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/pricing/engine";

export default async function AdminOverviewPage() {
  await requireAdminSession();
  const admin = createAdminClient();

  const [{ data: orders }, { data: pendingProofs }] = await Promise.all([
    admin
      .from("orders")
      .select("id, order_number, status, payment_status, total_amount, created_at, division:divisions(name)")
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    admin
      .from("proofs")
      .select("id")
      .in("status", ["pending_review", "revision_requested"]),
  ]);

  const allOrders = orders ?? [];
  const totalRevenue = allOrders
    .filter((o) => o.payment_status === "paid")
    .reduce((acc, o) => acc + Number(o.total_amount), 0);
  const inProduction = allOrders.filter((o) => o.status === "PRODUCTION").length;
  const completed = allOrders.filter((o) => o.status === "COMPLETED").length;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101B19]">
            Production Overview
          </h1>
          <p className="text-sm text-[#747A75]">
            Real-time operational snapshot across all six print divisions.
          </p>
        </div>
        <Link
          href="/admin/analytics"
          className="rounded-md border border-[#E7E7E0] bg-white px-4 py-2 text-xs font-semibold text-[#17251F] hover:border-[#17251F]"
        >
          View Analytics
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-4">
          <span className="text-xs uppercase text-[#747A75]">Total Orders</span>
          <p className="mt-1 font-display text-2xl font-bold text-[#101B19]">
            {allOrders.length}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs uppercase text-[#747A75]">Paid Revenue</span>
          <p className="mt-1 font-display text-2xl font-bold text-[#658B73]">
            {formatMoney(totalRevenue)}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs uppercase text-[#747A75]">Pending Proofs</span>
          <p className="mt-1 font-display text-2xl font-bold text-[#C78952]">
            {pendingProofs?.length ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs uppercase text-[#747A75]">In Production</span>
          <p className="mt-1 font-display text-2xl font-bold text-[#101B19]">
            {inProduction}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs uppercase text-[#747A75]">Completed</span>
          <p className="mt-1 font-display text-2xl font-bold text-[#101B19]">
            {completed}
          </p>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between border-b border-[#E7E7E0] pb-4">
          <h2 className="font-display text-lg font-bold text-[#101B19]">
            Recent Orders
          </h2>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-[#658B73] hover:underline"
          >
            Manage all orders →
          </Link>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E7E0] text-xs uppercase text-[#747A75]">
                <th className="py-2">Order #</th>
                <th className="py-2">Division</th>
                <th className="py-2">Pipeline</th>
                <th className="py-2">Payment</th>
                <th className="py-2">Total</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {allOrders.slice(0, 8).map((o) => (
                <tr key={o.id} className="border-b border-[#E7E7E0]/60">
                  <td className="py-3 font-mono text-xs font-semibold">
                    {o.order_number}
                  </td>
                  <td className="py-3 text-xs">
                    {(o.division as { name?: string })?.name}
                  </td>
                  <td className="py-3">
                    <Badge tone="dark">{o.status}</Badge>
                  </td>
                  <td className="py-3">
                    <Badge tone={o.payment_status === "paid" ? "sage" : "copper"}>
                      {o.payment_status}
                    </Badge>
                  </td>
                  <td className="py-3 font-semibold">
                    {formatMoney(Number(o.total_amount))}
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="text-xs font-semibold text-[#658B73] hover:underline"
                    >
                      Open →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
