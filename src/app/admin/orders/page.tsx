import Link from "next/link";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge, Input, Select, Button } from "@/components/ui/primitives";
import { PaymentStatusBadge } from "@/components/ui/payment-status-badge";
import { formatMoney } from "@/lib/pricing/engine";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireAdminSession();
  const { q, status, page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = 20;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createAdminClient();

  let query = admin
    .from("orders")
    .select(
      "id, order_number, status, payment_status, total_amount, created_at, division:divisions(name), customer:profiles(full_name, email), proofs(status)",
      { count: "exact" }
    )
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }
  if (q) {
    query = query.ilike("order_number", `%${q.trim()}%`);
  }

  const { data: orders, count } = await query.range(from, to);
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Order & Archive Management
      </h1>

      <Card className="p-4">
        <form method="GET" className="grid gap-3 sm:grid-cols-4">
          <Input
            name="q"
            placeholder="Search order # (e.g. DH-)"
            defaultValue={q || ""}
          />
          <Select name="status" defaultValue={status || ""}>
            <option value="">All Pipeline Stages</option>
            <option value="QUOTE">QUOTE</option>
            <option value="ORDER">ORDER</option>
            <option value="ARTWORK">ARTWORK</option>
            <option value="PROOF">PROOF</option>
            <option value="PRODUCTION">PRODUCTION</option>
            <option value="COMPLETED">COMPLETED</option>
          </Select>
          <Button type="submit">Filter</Button>
          <Link
            href="/admin/orders"
            className="inline-flex h-10 items-center justify-center rounded-md border border-[#E7E7E0] text-xs font-semibold text-[#17251F]"
          >
            Reset
          </Link>
        </form>
      </Card>

      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E7E0] text-xs uppercase text-[#747A75]">
                <th className="py-2">Order #</th>
                <th className="py-2">Customer</th>
                <th className="py-2">Division</th>
                <th className="py-2">Stage</th>
                <th className="py-2">Payment</th>
                <th className="py-2">Files Unlocked</th>
                <th className="py-2">Total</th>
                <th className="py-2 text-right">Manage</th>
              </tr>
            </thead>
            <tbody>
              {(orders ?? []).map((o) => {
                const customer = o.customer as {
                  full_name?: string;
                  email?: string;
                };
                const proofs = (o.proofs ?? []) as Array<{ status: string }>;
                const unlocked = proofs.some((p) => p.status === "approved");
                return (
                  <tr key={o.id} className="border-b border-[#E7E7E0]/60">
                    <td className="py-3 font-mono text-xs font-semibold">
                      {o.order_number}
                    </td>
                    <td className="py-3 text-xs">
                      <div className="font-medium text-[#101B19]">
                        {customer?.full_name || "Customer"}
                      </div>
                      <div className="text-[#747A75]">{customer?.email}</div>
                    </td>
                    <td className="py-3 text-xs">
                      {(o.division as { name?: string })?.name}
                    </td>
                    <td className="py-3">
                      <Badge tone="dark">{o.status}</Badge>
                    </td>
                    <td className="py-3">
                      <PaymentStatusBadge status={o.payment_status} />
                    </td>
                    <td className="py-3">
                      <Badge tone={unlocked ? "sage" : "copper"}>
                        {unlocked ? "Unlocked" : "Locked (Proof)"}
                      </Badge>
                    </td>
                    <td className="py-3 font-semibold">
                      {formatMoney(Number(o.total_amount))}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="rounded border border-[#E7E7E0] px-3 py-1.5 text-xs font-semibold hover:border-[#17251F]"
                      >
                        Production →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-[#E7E7E0] pt-4 text-xs text-[#747A75]">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link
                  href={`/admin/orders?page=${page - 1}${q ? `&q=${encodeURIComponent(q)}` : ""}${status ? `&status=${encodeURIComponent(status)}` : ""}`}
                  className="rounded border border-[#E7E7E0] px-3 py-1 font-semibold text-[#17251F]"
                >
                  Previous
                </Link>
              )}
              {page < totalPages && (
                <Link
                  href={`/admin/orders?page=${page + 1}${q ? `&q=${encodeURIComponent(q)}` : ""}${status ? `&status=${encodeURIComponent(status)}` : ""}`}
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
