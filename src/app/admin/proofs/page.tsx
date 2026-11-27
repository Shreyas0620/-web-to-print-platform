import Link from "next/link";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui/primitives";

export default async function AdminProofsPage() {
  await requireAdminSession();
  const admin = createAdminClient();

  const { data: proofs } = await admin
    .from("proofs")
    .select(
      "*, order:orders(order_number), customer:profiles!proofs_customer_id_fkey(full_name, email), revision_requests:proof_revision_requests(comment, created_at)"
    )
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Proof Management
      </h1>
      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E7E0] text-xs uppercase text-[#747A75]">
                <th className="py-2">Order #</th>
                <th className="py-2">Customer</th>
                <th className="py-2">Version</th>
                <th className="py-2">Status</th>
                <th className="py-2">Revision Message</th>
                <th className="py-2">Created</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {(proofs ?? []).map((p) => (
                <tr key={p.id} className="border-b border-[#E7E7E0]/60">
                  <td className="py-3 font-mono text-xs font-semibold">
                    {(p.order as { order_number?: string })?.order_number}
                  </td>
                  <td className="py-3 text-xs">
                    {(p.customer as { email?: string })?.email}
                  </td>
                  <td className="py-3 font-mono text-xs">v{p.version_number}</td>
                  <td className="py-3">
                    <Badge
                      tone={
                        p.status === "approved"
                          ? "sage"
                          : p.status === "revision_requested"
                          ? "copper"
                          : "neutral"
                      }
                    >
                      {p.status}
                    </Badge>
                  </td>
                  <td className="py-3 max-w-xs text-xs text-[#17251F]">
                    {(
                      p.revision_requests as Array<{ comment: string }> | undefined
                    )?.[0]?.comment ?? (
                      <span className="text-[#747A75]">—</span>
                    )}
                  </td>
                  <td className="py-3 text-xs text-[#747A75]">
                    {new Date(p.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/admin/orders/${p.order_id}`}
                      className="text-xs font-semibold text-[#658B73] hover:underline"
                    >
                      Manage Order →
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
