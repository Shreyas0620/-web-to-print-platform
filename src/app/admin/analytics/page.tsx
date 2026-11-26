import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/pricing/engine";
import { Download } from "lucide-react";

export default async function AdminAnalyticsPage() {
  await requireAdminSession();
  const admin = createAdminClient();

  const { data: orders } = await admin
    .from("orders")
    .select("total_amount, payment_status, status, division:divisions(name)")
    .is("deleted_at", null);

  const allOrders = orders ?? [];
  const paidOrders = allOrders.filter((o) => o.payment_status === "paid");
  const totalRevenue = paidOrders.reduce(
    (sum, o) => sum + Number(o.total_amount),
    0
  );
  const aov = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

  const byDivision = new Map<string, { count: number; revenue: number }>();
  for (const o of allOrders) {
    const divName = (o.division as { name?: string })?.name || "Other";
    const cur = byDivision.get(divName) ?? { count: 0, revenue: 0 };
    cur.count += 1;
    if (o.payment_status === "paid") cur.revenue += Number(o.total_amount);
    byDivision.set(divName, cur);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-[#101B19]">
          Business Analytics & Reports
        </h1>
        <a
          href="/api/admin/analytics/export"
          className="inline-flex items-center gap-2 rounded-md bg-[#17251F] px-4 py-2 text-xs font-semibold text-white"
        >
          <Download className="h-3.5 w-3.5" /> Export Xero-Ready CSV
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <span className="text-xs uppercase text-[#747A75]">Paid Revenue</span>
          <p className="mt-1 font-display text-3xl font-bold text-[#658B73]">
            {formatMoney(totalRevenue)}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs uppercase text-[#747A75]">
            Average Order Value
          </span>
          <p className="mt-1 font-display text-3xl font-bold text-[#101B19]">
            {formatMoney(aov)}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs uppercase text-[#747A75]">
            Completed Jobs
          </span>
          <p className="mt-1 font-display text-3xl font-bold text-[#101B19]">
            {allOrders.filter((o) => o.status === "COMPLETED").length}
          </p>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-[#101B19]">
          Performance by Division
        </h2>
        <div className="space-y-3">
          {Array.from(byDivision.entries()).map(([div, stats]) => (
            <div
              key={div}
              className="flex items-center justify-between rounded border border-[#E7E7E0] p-3 text-sm"
            >
              <span className="font-semibold text-[#101B19]">{div}</span>
              <span className="text-xs text-[#747A75]">
                {stats.count} orders
              </span>
              <span className="font-display font-bold text-[#658B73]">
                {formatMoney(stats.revenue)}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
