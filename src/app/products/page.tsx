import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getDivisions, getProducts } from "@/lib/catalog/queries";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { Card, Badge } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/pricing/engine";
import { ArrowRight } from "lucide-react";

export const revalidate = 60;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ division?: string }>;
}) {
  const { division } = await searchParams;
  const [divisions, products, session] = await Promise.all([
    getDivisions(),
    getProducts(division),
    getAuthenticatedSession(),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-[#E7E7E0] pb-8">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#658B73]">
            Parameter-Driven Catalogue
          </span>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#101B19]">
            Print & Fabrication Divisions
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#747A75]">
            Select any product to configure custom dimensions, material stock,
            finishing, and instant volume pricing.
          </p>

          {/* Division Filter Pills */}
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href="/products"
              className={`rounded-md border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                !division
                  ? "border-[#17251F] bg-[#17251F] text-white"
                  : "border-[#E7E7E0] bg-white text-[#17251F] hover:border-[#17251F]"
              }`}
            >
              All Divisions
            </Link>
            {divisions.map((d) => (
              <Link
                key={d.slug}
                href={`/products?division=${d.slug}`}
                className={`rounded-md border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  division === d.slug
                    ? "border-[#17251F] bg-[#17251F] text-white"
                    : "border-[#E7E7E0] bg-white text-[#17251F] hover:border-[#17251F]"
                }`}
              >
                {d.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <Link key={product.id} href={`/products/${product.slug}`}>
              <Card className="h-full overflow-hidden transition-all hover:border-[#17251F] hover:shadow-md">
                <div className="h-52 bg-[#E7E7E0]">
                  <img
                    src={
                      product.images?.[0] ||
                      "https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=800&q=80"
                    }
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="sage">{product.division?.name}</Badge>
                    {product.supports_variable_data && (
                      <Badge tone="copper">CSV Merge</Badge>
                    )}
                  </div>
                  <h2 className="mt-3 font-display text-lg font-bold text-[#101B19]">
                    {product.name}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#747A75] line-clamp-2">
                    {product.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-[#E7E7E0] pt-3 text-xs">
                    <span className="font-semibold text-[#17251F]">
                      From {formatMoney(Number(product.base_price))} base
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#658B73]">
                      Configure <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        {products.length === 0 && (
          <Card className="mt-10 p-10 text-center text-sm text-[#747A75]">
            No products found for this division yet. Connect Supabase and run
            the seed migration to populate all 6 divisions.
          </Card>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
