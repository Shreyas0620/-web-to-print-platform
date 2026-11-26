import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getGalleryItemBySlug } from "@/lib/catalog/queries";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { Badge, Card } from "@/components/ui/primitives";
import { ArrowLeft } from "lucide-react";

export const revalidate = 60;

export default async function GalleryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [item, session] = await Promise.all([
    getGalleryItemBySlug(slug),
    getAuthenticatedSession(),
  ]);

  if (!item) {
    notFound();
  }

  const specs = (item.specs ?? {}) as Record<string, string>;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={Boolean(session)} />
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          href="/gallery"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#747A75] hover:text-[#17251F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Work Gallery
        </Link>

        <div className="mt-6 grid gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <img
              src={item.image_url}
              alt={item.title}
              className="w-full rounded-lg border border-[#E7E7E0] object-cover"
            />
          </div>
          <div className="space-y-5 md:col-span-5">
            {item.division && <Badge tone="sage">{item.division.name}</Badge>}
            <h1 className="font-display text-3xl font-bold text-[#101B19]">
              {item.title}
            </h1>
            <p className="text-sm leading-relaxed text-[#747A75]">
              {item.description}
            </p>
            <Card className="p-5 space-y-2.5 text-xs">
              <h3 className="font-display text-sm font-bold text-[#101B19]">
                Job Specifications
              </h3>
              {Object.entries(specs).map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-[#E7E7E0]/60 pb-1.5">
                  <span className="text-[#747A75]">{k}</span>
                  <span className="font-semibold text-[#17251F]">{v}</span>
                </div>
              ))}
            </Card>
            <Link
              href={
                item.division
                  ? `/products?division=${item.division.slug}`
                  : "/products"
              }
              className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#17251F] text-sm font-semibold text-white hover:bg-[#101B19]"
            >
              Configure Similar Product
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
