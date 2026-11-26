import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { Card, Badge } from "@/components/ui/primitives";

export default async function AboutPage() {
  const session = await getAuthenticatedSession();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Badge tone="sage">About Digital Heroes</Badge>
          <h1 className="mt-2 font-display text-4xl font-bold text-[#101B19]">
            Boutique Industrial Print & Fabrication
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#747A75]">
            Digital Heroes brings six specialized production divisions—Labels &
            Stickers, Race & Event Numbers, MTB Boards, Stamps, Trophies, and
            Laser-Cut Work—onto a single owned web-to-print platform.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold text-[#101B19]">
              Print-Safe Engineering
            </h2>
            <p className="mt-2 text-sm text-[#747A75]">
              Our in-browser designer constrains artwork to physical bleed and
              safe zones, while our server-side engine validates geometry and
              renders 300+ DPI PDFs and PNGs only after explicit proof approval.
            </p>
          </Card>
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold text-[#101B19]">
              Built for Repeat Runs
            </h2>
            <p className="mt-2 text-sm text-[#747A75]">
              Saved designs, versioned proof history, CSV variable-data merge,
              and one-click reordering with live price recalculation eliminate
              manual prepress friction.
            </p>
          </Card>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
