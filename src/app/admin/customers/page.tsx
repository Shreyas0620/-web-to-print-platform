import Link from "next/link";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui/primitives";

export default async function AdminCustomersPage() {
  await requireAdminSession();
  const admin = createAdminClient();

  const { data: customers } = await admin
    .from("profiles")
    .select("id, email, full_name, company_name, is_active, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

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
      </Card>
    </div>
  );
}
