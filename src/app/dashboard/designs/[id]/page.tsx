import { notFound } from "next/navigation";
import { requireCustomerSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { DesignerWorkspaceClient } from "@/components/designer/designer-workspace-client";
import type { Product } from "@/types/domain";

export default async function EditSavedDesignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireCustomerSession();
  const supabase = await createClient();

  const { data: design } = await supabase
    .from("designs")
    .select("*, product:products(*, division:divisions(*), materials:product_materials(*))")
    .eq("id", id)
    .eq("customer_id", session.userId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!design || !design.product) {
    notFound();
  }

  const { data: templates } = await supabase
    .from("product_templates")
    .select("id, name, description, canvas_json")
    .eq("product_id", design.product_id)
    .eq("is_active", true);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#101B19]">
          Edit Artwork — {design.title}
        </h1>
        <p className="text-xs text-[#747A75]">
          Version {design.current_version} · Saving updates creates a new
          version and requires fresh proof approval if ordered.
        </p>
      </div>
      <DesignerWorkspaceClient
        product={design.product as unknown as Product}
        templates={templates ?? []}
        initialDesign={{
          id: design.id,
          title: design.title,
          width_mm: Number(design.width_mm),
          height_mm: Number(design.height_mm),
          canvas_json: design.canvas_json,
        }}
      />
    </div>
  );
}
