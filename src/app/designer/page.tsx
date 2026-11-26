import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getProductBySlug, getProducts } from "@/lib/catalog/queries";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { DesignerWorkspaceClient } from "@/components/designer/designer-workspace-client";

export default async function DesignerPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; designId?: string }>;
}) {
  const { product: productSlug, designId } = await searchParams;
  const session = await getAuthenticatedSession();

  let product = productSlug ? await getProductBySlug(productSlug) : null;
  if (!product) {
    const all = await getProducts();
    product = all[0] ?? null;
  }

  if (!product) {
    redirect("/products");
  }

  const supabase = await createClient();
  const { data: templates } = await supabase
    .from("product_templates")
    .select("id, name, description, canvas_json")
    .eq("product_id", product.id)
    .eq("is_active", true);

  let initialDesign = null;
  if (designId && session) {
    const { data: d } = await supabase
      .from("designs")
      .select("id, title, width_mm, height_mm, canvas_json")
      .eq("id", designId)
      .eq("customer_id", session.userId)
      .maybeSingle();
    initialDesign = d ?? null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#658B73]">
            Web-to-Print Studio
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#101B19]">
            Artwork Designer — {product.name}
          </h1>
        </div>

        <DesignerWorkspaceClient
          product={product}
          templates={templates ?? []}
          initialDesign={initialDesign}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
