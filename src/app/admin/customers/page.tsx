import Link from "next/link";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui/primitives";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdminSession();
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = 25;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const admin = createAdminClient();

  const { data: customers, count } = await admin
    .from("profiles")
    .select("id, email, full_name, company_name, is_active, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(from, to);

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Customer Accounts
      </h1>
      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E7E0] text-xs uppercase text-[#747A75]">
                <th className="py-2">Name</th>
                <th className="py-2">Email</th>
                <th className="py-2">Company</th>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Details</th>
              </tr>
            </thead>
            <tbody>
              {(customers ?? []).map((c) => (
                <tr key={c.id} className="border-b border-[#E7E7E0]/60">
                  <td className="py-3 font-medium text-[#101B19]">
                    {c.full_name || "—"}
                  </td>
                  <td className="py-3 text-xs text-[#747A75]">{c.email}</td>
                  <td className="py-3 text-xs">{c.company_name || "—"}</td>
                  <td className="py-3">
                    <Badge tone={c.is_active ? "sage" : "neutral"}>
                      {c.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/admin/customers/${c.id}`}
                      className="text-xs font-semibold text-[#658B73] hover:underline"
                    >
                      View History →
                    </Link>
                  </td>
                </tr>
              ))}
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
                  href={`/admin/customers?page=${page - 1}`}
                  className="rounded border border-[#E7E7E0] px-3 py-1 font-semibold text-[#17251F]"
                >
                  Previous
                </Link>
              )}
              {page < totalPages && (
                <Link
                  href={`/admin/customers?page=${page + 1}`}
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
