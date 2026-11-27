import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import {
  DivisionsGrid,
  HeroSection,
  HowItWorksSection,
  LiveCalculatorPreview,
  TestimonialsAndCtaSection,
} from "@/components/storefront/home-sections";
import { getDivisions, getGalleryItems } from "@/lib/catalog/queries";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { Card, Badge } from "@/components/ui/primitives";
import { ArrowRight } from "lucide-react";

export const revalidate = 60;

export default async function HomePage() {
  const [divisions, featuredWork, session] = await Promise.all([
    getDivisions(),
    getGalleryItems(true),
    getAuthenticatedSession(),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={Boolean(session)} isAdmin={Boolean(session?.isAdmin)} />
      <main className="flex-1">
        <HeroSection />
        <DivisionsGrid divisions={divisions} />

        {/* Featured Work Gallery */}
        {featuredWork.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-widest text-[#658B73]">
                  Our Work
                </span>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#101B19]">
                  Recent Production Highlights
                </h2>
              </div>
              <Link
                href="/gallery"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#17251F] hover:text-[#658B73]"
              >
                View all work <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredWork.slice(0, 4).map((item) => (
                <Link key={item.id} href={`/gallery/${item.slug}`}>
                  <Card className="h-full overflow-hidden transition-all hover:border-[#17251F]">
                    <img
                      src={item.image_url}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="h-44 w-full object-cover"
                    />
                    <div className="p-4">
                      {item.division && (
                        <Badge tone="neutral">{item.division.name}</Badge>
                      )}
                      <h3 className="mt-2 font-display text-base font-bold text-[#101B19]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#747A75] line-clamp-2">
                        {item.summary}
                      </p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}

        <HowItWorksSection />
        <LiveCalculatorPreview />
        <TestimonialsAndCtaSection />
      </main>
      <SiteFooter />
    </div>
  );
}
