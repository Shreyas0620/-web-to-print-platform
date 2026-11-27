import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getGalleryItems } from "@/lib/catalog/queries";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { Card, Badge } from "@/components/ui/primitives";

export const revalidate = 60;

export default async function GalleryPage() {
  const [items, session] = await Promise.all([
    getGalleryItems(false),
    getAuthenticatedSession(),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-[#E7E7E0] pb-8">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#658B73]">
            Production Portfolio
          </span>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#101B19]">
            Our Work Across Six Divisions
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#747A75]">
            Explore real-world print specs, materials, and finishing combinations
            produced on the Digital Heroes platform.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link key={item.id} href={`/gallery/${item.slug}`}>
              <Card className="h-full overflow-hidden transition-all hover:border-[#17251F] hover:shadow-md">
                <img
                  src={item.image_url}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="h-56 w-full object-cover"
                />
                <div className="p-5">
                  {item.division && (
                    <Badge tone="sage">{item.division.name}</Badge>
                  )}
                  <h2 className="mt-3 font-display text-lg font-bold text-[#101B19]">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#747A75]">{item.summary}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
