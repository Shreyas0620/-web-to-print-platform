import Link from "next/link";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/pricing/engine";

export default async function AdminProductsPage() {
  await requireAdminSession();
  const admin = createAdminClient();

  const { data: products } = await admin
    .from("products")
    .select("*, division:divisions(name)")
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-[#101B19]">
          Product Catalogue
        </h1>
        <Link
          href="/admin/products/new"
          className="rounded-md bg-[#17251F] px-4 py-2 text-xs font-semibold text-white"
        >
          + New Product
        </Link>
      </div>

      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E7E0] text-xs uppercase text-[#747A75]">
                <th className="py-2">Product</th>
                <th className="py-2">Division</th>
                <th className="py-2">Base Price</th>
                <th className="py-2">Bounds (mm)</th>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {(products ?? []).map((p) => (
                <tr key={p.id} className="border-b border-[#E7E7E0]/60">
                  <td className="py-3 font-medium text-[#101B19]">{p.name}</td>
                  <td className="py-3 text-xs text-[#747A75]">
                    {(p.division as { name?: string })?.name}
                  </td>
                  <td className="py-3">{formatMoney(Number(p.base_price))}</td>
                  <td className="py-3 text-xs text-[#747A75]">
                    {p.min_width_mm}–{p.max_width_mm} × {p.min_height_mm}–{p.max_height_mm}
                  </td>
                  <td className="py-3">
                    <Badge tone={p.is_active ? "sage" : "neutral"}>
                      {p.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="rounded border border-[#E7E7E0] px-2.5 py-1 text-xs font-semibold text-[#17251F] hover:border-[#17251F]"
                    >
                      Edit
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
