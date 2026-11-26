import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import {
  getBusinessPricingSettings,
  getProductBySlug,
} from "@/lib/catalog/queries";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { ProductConfigurator } from "@/components/storefront/product-configurator";
import { Badge, Card } from "@/components/ui/primitives";
import { ArrowLeft } from "lucide-react";

export const revalidate = 60;

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, settings, session] = await Promise.all([
    getProductBySlug(slug),
    getBusinessPricingSettings(),
    getAuthenticatedSession(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#747A75] hover:text-[#17251F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Catalogue
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-12">
          {/* Product Gallery & Specs */}
          <div className="space-y-6 lg:col-span-5">
            <div className="overflow-hidden rounded-lg border border-[#E7E7E0] bg-white">
              <img
                src={
                  product.images?.[0] ||
                  "https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=900&q=80"
                }
                alt={product.name}
                className="h-80 w-full object-cover"
              />
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge tone="sage">{product.division?.name}</Badge>
                {product.supports_variable_data && (
                  <Badge tone="copper">Supports CSV Variable Data</Badge>
                )}
              </div>
              <h1 className="font-display text-3xl font-bold text-[#101B19]">
                {product.name}
              </h1>
              <p className="text-sm leading-relaxed text-[#747A75]">
                {product.description}
              </p>
            </div>

            <Card className="p-5 space-y-2.5 text-xs">
              <h3 className="font-display text-sm font-bold text-[#101B19]">
                Production Specifications
              </h3>
              <div className="flex justify-between text-[#747A75]">
                <span>Allowed Width</span>
                <span className="font-medium text-[#17251F]">
                  {product.min_width_mm} – {product.max_width_mm} mm
                </span>
              </div>
              <div className="flex justify-between text-[#747A75]">
                <span>Allowed Height</span>
                <span className="font-medium text-[#17251F]">
                  {product.min_height_mm} – {product.max_height_mm} mm
                </span>
              </div>
              <div className="flex justify-between text-[#747A75]">
                <span>Print Resolution</span>
                <span className="font-medium text-[#17251F]">
                  {product.print_dpi} DPI
                </span>
              </div>
              <div className="flex justify-between text-[#747A75]">
                <span>Bleed / Safe Margin</span>
                <span className="font-medium text-[#17251F]">
                  {product.bleed_mm} mm / {product.safe_margin_mm} mm
                </span>
              </div>
            </Card>
          </div>

          {/* Dynamic Configurator */}
          <div className="lg:col-span-7">
            <ProductConfigurator
              product={product}
              currency={settings.currency}
              tax={settings.tax}
              discountTiers={settings.discountTiers}
            />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
