"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Layers,
  Ruler,
  ShieldCheck,
  Sliders,
  Sparkles,
} from "lucide-react";
import { Card, Badge, Select, Input } from "@/components/ui/primitives";
import {
  calculateOrderPricing,
  DEFAULT_DISCOUNT_TIERS,
  formatMoney,
} from "@/lib/pricing/engine";
import type { Division } from "@/types/domain";

const FALLBACK_DIVISIONS: Division[] = [
  {
    id: "1",
    name: "Labels & Stickers",
    slug: "labels-stickers",
    short_tagline: "Die-cut vinyl, waterproof rolls, and industrial asset decals.",
    description: "",
    image_url: "https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=800&q=80",
    sort_order: 1,
    is_active: true,
  },
  {
    id: "2",
    name: "Race & Event Numbers",
    slug: "race-event-numbers",
    short_tagline: "Tyvek bibs, variable-data numbering, and weather-proof event tags.",
    description: "",
    image_url: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=800&q=80",
    sort_order: 2,
    is_active: true,
  },
  {
    id: "3",
    name: "MTB Boards",
    slug: "mtb-boards",
    short_tagline: "High-impact trail number plates for downhill and enduro racing.",
    description: "",
    image_url: "https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?auto=format&fit=crop&w=800&q=80",
    sort_order: 3,
    is_active: true,
  },
  {
    id: "4",
    name: "Stamps",
    slug: "stamps",
    short_tagline: "Self-inking, pre-inked, and heavy-duty industrial rubber stamps.",
    description: "",
    image_url: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=800&q=80",
    sort_order: 4,
    is_active: true,
  },
  {
    id: "5",
    name: "Trophies",
    slug: "trophies",
    short_tagline: "Custom acrylic, anodized aluminum, and timber awards.",
    description: "",
    image_url: "https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&w=800&q=80",
    sort_order: 5,
    is_active: true,
  },
  {
    id: "6",
    name: "Laser-Cut Work",
    slug: "laser-cut-work",
    short_tagline: "Architectural acrylic, birch ply, and stainless steel stencil fabrication.",
    description: "",
    image_url: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
    sort_order: 6,
    is_active: true,
  },
];

export function HeroSection() {
  return (
    <section className="border-b border-[#E7E7E0] bg-[#F7F6F2]">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-6 lg:col-span-6"
        >
          <Badge tone="sage">Six Print Divisions · One Owned Platform</Badge>
          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#101B19] sm:text-5xl lg:text-[3.4rem]">
            Your Ideas. Our Craft. Print Without Limits.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-[#747A75] sm:text-lg">
            From precision labels to race-day essentials, bring your ideas to
            life with custom printing built around your needs. Configure exact
            dimensions, design inside print-safe zones, and approve proofs online.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/products"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[#17251F] px-6 text-sm font-semibold text-[#F7F6F2] hover:bg-[#101B19]"
            >
              Explore Products <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/gallery"
              className="inline-flex h-12 items-center justify-center rounded-md border border-[#E7E7E0] bg-white px-6 text-sm font-semibold text-[#17251F] hover:border-[#17251F]"
            >
              View Our Work
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-4 border-t border-[#E7E7E0] pt-6 text-xs text-[#747A75]">
            <div>
              <span className="block font-display text-lg font-bold text-[#101B19]">300+ DPI</span>
              Server print engine
            </div>
            <div>
              <span className="block font-display text-lg font-bold text-[#101B19]">Instant</span>
              Live volume pricing
            </div>
            <div>
              <span className="block font-display text-lg font-bold text-[#101B19]">v1 → vN</span>
              Versioned proof gate
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid grid-cols-2 gap-4 lg:col-span-6"
        >
          <div className="space-y-4">
            <div className="overflow-hidden rounded-lg border border-[#E7E7E0] bg-white">
              <img
                src="https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=700&q=80"
                alt="Precision die-cut labels and stickers"
                loading="eager"
                decoding="async"
                className="h-52 w-full object-cover"
              />
              <div className="p-3 text-xs font-medium text-[#17251F]">
                Custom Vinyl & Roll Labels
              </div>
            </div>
            <div className="overflow-hidden rounded-lg border border-[#E7E7E0] bg-white">
              <img
                src="https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=700&q=80"
                alt="Precision laser-cut acrylic and steel fabrication"
                className="h-40 w-full object-cover"
              />
              <div className="p-3 text-xs font-medium text-[#17251F]">
                Laser-Cut Acrylic & Stencils
              </div>
            </div>
          </div>
          <div className="space-y-4 pt-8">
            <div className="overflow-hidden rounded-lg border border-[#E7E7E0] bg-white">
              <img
                src="https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=700&q=80"
                alt="Tyvek race bibs with variable data numbering"
                className="h-40 w-full object-cover"
              />
              <div className="p-3 text-xs font-medium text-[#17251F]">
                CSV Variable-Data Race Bibs
              </div>
            </div>
            <div className="overflow-hidden rounded-lg border border-[#E7E7E0] bg-white">
              <img
                src="https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&w=700&q=80"
                alt="Custom cast acrylic and walnut trophies"
                className="h-52 w-full object-cover"
              />
              <div className="p-3 text-xs font-medium text-[#17251F]">
                Bespoke Awards & Trophies
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function DivisionsGrid({ divisions }: { divisions: Division[] }) {
  const list = divisions.length >= 6 ? divisions : FALLBACK_DIVISIONS;

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#658B73]">
            Product Divisions
          </span>
          <h2 className="mt-1 font-display text-3xl font-bold text-[#101B19]">
            Six Specialized Print & Fabrication Lines
          </h2>
        </div>
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#17251F] hover:text-[#658B73]"
        >
          Browse full catalogue <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((div) => (
          <Link
            key={div.slug}
            href={`/products?division=${div.slug}`}
            className="group overflow-hidden rounded-lg border border-[#E7E7E0] bg-white transition-all hover:border-[#17251F] hover:shadow-md"
          >
            <div className="relative h-48 overflow-hidden bg-[#E7E7E0]">
              <img
                src={
                  div.image_url ||
                  "https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=800&q=80"
                }
                alt={div.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="p-5">
              <h3 className="font-display text-lg font-bold text-[#101B19]">
                {div.name}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#747A75]">
                {div.short_tagline}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#658B73] group-hover:text-[#17251F]">
                Explore Division <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  const steps = [
    {
      num: "01",
      title: "Configure",
      desc: "Set custom width, height, material stock, finishing, and quantity with instant volume discounts.",
      icon: Sliders,
    },
    {
      num: "02",
      title: "Design",
      desc: "Build artwork in our constrained browser designer or upload print-ready PDF, SVG, AI, or PNG files.",
      icon: Layers,
    },
    {
      num: "03",
      title: "Approve",
      desc: "Review versioned proofs (v1, v2...) in your dashboard and sign off before production unlocks.",
      icon: FileCheck2,
    },
    {
      num: "04",
      title: "Print",
      desc: "Our server-side 300+ DPI engine outputs bleed-accurate PDFs and dispatches your order.",
      icon: CheckCircle2,
    },
  ];

  return (
    <section className="border-y border-[#E7E7E0] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#658B73]">
            Workflow
          </span>
          <h2 className="mt-1 font-display text-3xl font-bold text-[#101B19]">
            Configure → Design → Approve → Print
          </h2>
          <p className="mt-2 text-sm text-[#747A75]">
            Every job moves through a deterministic, auditable pipeline from
            live quote to production floor.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div
              key={s.num}
              className="rounded-lg border border-[#E7E7E0] bg-[#F7F6F2] p-6"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold tracking-widest text-[#C78952]">
                  {s.num}
                </span>
                <s.icon className="h-5 w-5 text-[#658B73]" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-[#101B19]">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#747A75]">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LiveCalculatorPreview() {
  const [preset, setPreset] = useState<"labels" | "bibs" | "mtb">("labels");
  const [widthMm, setWidthMm] = useState(80);
  const [heightMm, setHeightMm] = useState(80);
  const [quantity, setQuantity] = useState(100);

  const rates = {
    labels: { base: 180, setup: 150, mat: 0.14, label: "White Cast Vinyl" },
    bibs: { base: 300, setup: 250, mat: 0.06, label: "DuPont Tyvek 1073D" },
    mtb: { base: 350, setup: 250, mat: 0.15, label: "0.8mm Polypropylene" },
  }[preset];

  const pricing = calculateOrderPricing({
    basePrice: rates.base,
    setupFee: rates.setup,
    widthMm: Math.max(20, widthMm),
    heightMm: Math.max(20, heightMm),
    materialRatePerSqCm: rates.mat,
    quantity: Math.max(1, quantity),
    finishingRatesPerUnit: [0],
    discountTiers: DEFAULT_DISCOUNT_TIERS,
    taxRate: 0.18,
  });

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <Badge tone="copper">Instant Pricing Engine</Badge>
          <h2 className="font-display text-3xl font-bold text-[#101B19]">
            Live Calculator. Zero Waiting for Quotes.
          </h2>
          <p className="text-sm leading-relaxed text-[#747A75]">
            Test our parameter-driven pricing engine. Dimensions, material area,
            setup charges, automatic volume discounts, and GST/VAT-inclusive
            totals update in real time—and are recalculated on the server at
            checkout.
          </p>
          <ul className="space-y-2 pt-2 text-sm text-[#17251F]">
            <li className="flex items-center gap-2">
              <Ruler className="h-4 w-4 text-[#658B73]" /> Dynamic sizing—no SKU
              bloat
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#658B73]" /> Automatic volume
              tiers (up to 20% off)
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#658B73]" /> Decimal-safe
              server verification
            </li>
          </ul>
        </div>

        <Card className="p-6 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#747A75]">
                Product Family
              </label>
              <Select
                value={preset}
                onChange={(e) =>
                  setPreset(e.target.value as "labels" | "bibs" | "mtb")
                }
              >
                <option value="labels">Labels & Stickers (Cast Vinyl)</option>
                <option value="bibs">Race & Event Bibs (Tyvek)</option>
                <option value="mtb">MTB Handlebar Boards (Poly)</option>
              </Select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#747A75]">
                Quantity
              </label>
              <Input
                type="number"
                min={1}
                max={10000}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#747A75]">
                Width (mm)
              </label>
              <Input
                type="number"
                min={20}
                max={900}
                value={widthMm}
                onChange={(e) => setWidthMm(Math.max(20, Number(e.target.value)))}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#747A75]">
                Height (mm)
              </label>
              <Input
                type="number"
                min={20}
                max={900}
                value={heightMm}
                onChange={(e) => setHeightMm(Math.max(20, Number(e.target.value)))}
              />
            </div>
          </div>

          <div className="mt-6 grid gap-4 rounded-md border border-[#E7E7E0] bg-[#F7F6F2] p-4 sm:grid-cols-3">
            <div>
              <span className="text-xs text-[#747A75]">Per Unit (incl. tax)</span>
              <p className="font-display text-xl font-bold text-[#101B19]">
                {formatMoney(pricing.unitPriceInclusive)}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#747A75]">Volume Discount</span>
              <p className="font-display text-xl font-bold text-[#658B73]">
                {pricing.discountPercent}% ({formatMoney(pricing.discountAmount)})
              </p>
            </div>
            <div>
              <span className="text-xs text-[#747A75]">
                Estimated Total (incl. 18% GST)
              </span>
              <p className="font-display text-xl font-bold text-[#101B19]">
                {formatMoney(pricing.totalPayable)}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-[#747A75]">
            <span>Material: {rates.label}</span>
            <Link
              href="/products"
              className="font-semibold text-[#17251F] hover:underline"
            >
              Configure full specs →
            </Link>
          </div>
        </Card>
      </div>
    </section>
  );
}

export function TestimonialsAndCtaSection() {
  const demoReviews = [
    {
      quote:
        "Uploading our 800-runner CSV and seeing every bib auto-fit without manual layout tweaks saved us two full days before race morning.",
      author: "Demo Review — Endurance Event Director",
      division: "Race & Event Numbers",
    },
    {
      quote:
        "The proof approval gate meant our packaging labels went to press only after our brand team signed off on v2.",
      author: "Demo Review — Specialty Roastery Lead",
      division: "Labels & Stickers",
    },
    {
      quote:
        "Clean dimensions, instant volume pricing, and one-click reordering for our quarterly trail series.",
      author: "Demo Review — MTB Series Coordinator",
      division: "MTB Boards",
    },
  ];

  return (
    <>
      <section className="border-t border-[#E7E7E0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#658B73]">
                Customer Stories
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#101B19]">
                Built for Makers, Events & Industry
              </h2>
            </div>
            <Badge tone="neutral">Demo Content</Badge>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {demoReviews.map((r, i) => (
              <Card key={i} className="p-6 bg-[#F7F6F2]">
                <Badge tone="sage">{r.division}</Badge>
                <p className="mt-4 text-sm leading-relaxed text-[#17251F]">
                  &ldquo;{r.quote}&rdquo;
                </p>
                <p className="mt-4 text-xs font-medium text-[#747A75]">
                  {r.author}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#17251F] text-[#F7F6F2]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div>
            <h2 className="font-display text-3xl font-bold">
              Ready to send your first job to press?
            </h2>
            <p className="mt-2 text-sm text-[#E7E7E0]/80">
              Configure your product, design inside safe print boundaries, and
              get instant pricing.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/products"
              className="inline-flex h-11 items-center justify-center rounded-md bg-[#C78952] px-6 text-sm font-semibold text-white hover:bg-[#b37844]"
            >
              Start Your Order
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-11 items-center justify-center rounded-md border border-white/25 px-6 text-sm font-semibold text-white hover:bg-white/10"
            >
              Talk to Production
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
