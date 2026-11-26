import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#E7E7E0] bg-[#101B19] text-[#F7F6F2]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded bg-[#658B73] font-display text-sm font-bold text-[#101B19]">
                DH
              </span>
              <span className="font-display text-lg font-bold tracking-tight">
                digital heroes
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#E7E7E0]/75">
              Six precision print & fabrication divisions under one owned
              web-to-print platform. Built for makers, events, and industry.
            </p>
          </div>

          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-widest text-[#658B73]">
              Print Divisions
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-[#E7E7E0]/80">
              <li><Link href="/products?division=labels-stickers" className="hover:text-white">Labels & Stickers</Link></li>
              <li><Link href="/products?division=race-event-numbers" className="hover:text-white">Race & Event Numbers</Link></li>
              <li><Link href="/products?division=mtb-boards" className="hover:text-white">MTB Boards</Link></li>
              <li><Link href="/products?division=stamps" className="hover:text-white">Stamps</Link></li>
              <li><Link href="/products?division=trophies" className="hover:text-white">Trophies</Link></li>
              <li><Link href="/products?division=laser-cut-work" className="hover:text-white">Laser-Cut Work</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-widest text-[#658B73]">
              Platform
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-[#E7E7E0]/80">
              <li><Link href="/gallery" className="hover:text-white">Work Gallery</Link></li>
              <li><Link href="/pricing" className="hover:text-white">Pricing & Discounts</Link></li>
              <li><Link href="/track-order" className="hover:text-white">Track Order</Link></li>
              <li><Link href="/dashboard" className="hover:text-white">Customer Dashboard</Link></li>
              <li><Link href="/about" className="hover:text-white">About Digital Heroes</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-widest text-[#658B73]">
              Production Standards
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-[#E7E7E0]/80">
              <li>300–600 DPI Server Print Engine</li>
              <li>Automated Bleed & Crop Marks</li>
              <li>Versioned Proof Approval Gate</li>
              <li>CSV Variable-Data Batch Merge</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#E7E7E0]/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Digital Heroes Web-to-Print Platform.</p>
          <p>Boutique Industrial Print & Fabrication</p>
        </div>
      </div>
    </footer>
  );
}
