import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getBusinessPricingSettings } from "@/lib/catalog/queries";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { Card, Badge } from "@/components/ui/primitives";

export const revalidate = 60;

export default async function PricingPage() {
  const [settings, session] = await Promise.all([
    getBusinessPricingSettings(),
    getAuthenticatedSession(),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        <div>
          <Badge tone="copper">Transparent Transactional Pricing</Badge>
          <h1 className="mt-2 font-display text-4xl font-bold text-[#101B19]">
            How Digital Heroes Pricing Works
          </h1>
          <p className="mt-2 text-sm text-[#747A75]">
            No subscriptions, no hidden setup surprises, and no waiting on
            manual quotes. Every order is priced deterministically by area,
            material, finishing, and quantity.
          </p>
        </div>

        <Card className="p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#101B19]">
            Formula Breakdown
          </h2>
          <div className="rounded-md bg-[#F7F6F2] p-4 font-mono text-xs text-[#17251F] space-y-1">
            <p>area_cm² = (width_mm × height_mm) / 100</p>
            <p>material_cost = area_cm² × material_rate × quantity</p>
            <p>subtotal = base_price + setup_fee + material_cost + finishing_cost</p>
            <p>taxable = subtotal × (1 - volume_discount_percent / 100)</p>
            <p>total = taxable × (1 + {Math.round(settings.tax.rate * 100)}% {settings.tax.label})</p>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-xl font-bold text-[#101B19]">
            Automatic Volume Discount Tiers
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E7E0] text-xs uppercase text-[#747A75]">
                  <th className="py-2">Quantity Range</th>
                  <th className="py-2">Discount</th>
                </tr>
              </thead>
              <tbody>
                {settings.discountTiers.map((t, i) => (
                  <tr key={i} className="border-b border-[#E7E7E0]/60">
                    <td className="py-3 font-medium text-[#17251F]">
                      {t.min_quantity} – {t.max_quantity ?? "∞"} units
                    </td>
                    <td className="py-3 font-semibold text-[#658B73]">
                      {t.discount_percent}% off
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-6">
            <Link
              href="/products"
              className="inline-flex h-10 items-center justify-center rounded-md bg-[#17251F] px-5 text-sm font-semibold text-white"
            >
              Configure a Product
            </Link>
          </div>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
