import Link from "next/link";
import { requireCustomerSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, Badge } from "@/components/ui/primitives";

export default async function CustomerDesignsPage() {
  const session = await requireCustomerSession();
  const supabase = await createClient();

  const { data: designs } = await supabase
    .from("designs")
    .select("*, product:products(name, slug)")
    .eq("customer_id", session.userId)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-[#101B19]">
          Saved Designs
        </h1>
        <Link
          href="/designer"
          className="rounded-md bg-[#17251F] px-4 py-2 text-xs font-semibold text-white"
        >
          New Design
        </Link>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {(designs ?? []).map((d) => (
          <Card key={d.id} className="overflow-hidden flex flex-col">
            <div className="h-44 bg-[#F7F6F2] flex items-center justify-center p-4">
              {d.preview_data_url ? (
                <img
                  src={d.preview_data_url}
                  alt={d.title}
                  loading="lazy"
                  decoding="async"
                  className="max-h-full object-contain"
                />
              ) : (
                <span className="text-xs text-[#747A75]">Canvas Artwork</span>
              )}
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">v{d.current_version}</Badge>
                  <span className="text-[11px] text-[#747A75]">
                    {d.width_mm} × {d.height_mm} mm
                  </span>
                </div>
                <h2 className="mt-2 font-display text-base font-bold text-[#101B19]">
                  {d.title}
                </h2>
                <p className="text-xs text-[#747A75]">
                  {(d.product as { name?: string })?.name}
                </p>
              </div>
              <Link
                href={`/dashboard/designs/${d.id}`}
                className="inline-flex h-9 items-center justify-center rounded-md border border-[#E7E7E0] text-xs font-semibold text-[#17251F] hover:border-[#17251F]"
              >
                Edit Artwork
              </Link>
            </div>
          </Card>
        ))}
      </div>

      {(designs ?? []).length === 0 && (
        <Card className="p-10 text-center text-sm text-[#747A75]">
          No saved designs yet. Open the{" "}
          <Link href="/designer" className="font-semibold text-[#17251F] underline">
            Web-to-Print Designer
          </Link>{" "}
          to create your first artwork.
        </Card>
      )}
    </div>
  );
}
