import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/pricing/engine";

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession();
  const { id } = await params;
  const admin = createAdminClient();

  const [{ data: customer }, { data: orders }] = await Promise.all([
    admin
      .from("profiles")
      .select("id, email, full_name, company_name, phone, is_active, created_at")
      .eq("id", id)
      .maybeSingle(),
    admin
      .from("orders")
      .select("id, order_number, status, total_amount, created_at")
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!customer) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/customers"
        className="text-xs font-semibold text-[#658B73] hover:underline"
      >
        ← Back to Customers
      </Link>
      <Card className="p-6 space-y-2">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold text-[#101B19]">
            {customer.full_name || customer.email}
          </h1>
          <Badge tone={customer.is_active ? "sage" : "neutral"}>
            {customer.is_active ? "Active" : "Inactive"}
          </Badge>
        </div>
        <p className="text-xs text-[#747A75]">
          {customer.email} · {customer.company_name || "Individual"} ·{" "}
          {customer.phone || "No phone"}
        </p>
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-[#101B19]">
          Customer Orders ({orders?.length ?? 0})
        </h2>
        <div className="space-y-2">
          {(orders ?? []).map((o) => (
            <div
              key={o.id}
              className="flex items-center justify-between rounded border border-[#E7E7E0] p-3 text-xs"
            >
              <span className="font-mono font-bold">{o.order_number}</span>
              <Badge tone="dark">{o.status}</Badge>
              <span className="font-semibold">
                {formatMoney(Number(o.total_amount))}
              </span>
              <Link
                href={`/admin/orders/${o.id}`}
                className="font-semibold text-[#658B73] hover:underline"
              >
                Open →
              </Link>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
