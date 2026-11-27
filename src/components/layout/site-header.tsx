"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import { NotificationBell } from "@/components/layout/notification-bell";
import { cn } from "@/lib/utils";

const DIVISIONS = [
  { name: "Labels & Stickers", slug: "labels-stickers" },
  { name: "Race & Event Numbers", slug: "race-event-numbers" },
  { name: "MTB Boards", slug: "mtb-boards" },
  { name: "Stamps", slug: "stamps" },
  { name: "Trophies", slug: "trophies" },
  { name: "Laser-Cut Work", slug: "laser-cut-work" },
];

export function SiteHeader({
  isAuthenticated = false,
  isAdmin = false,
}: {
  isAuthenticated?: boolean;
  isAdmin?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { item } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-colors duration-200",
        scrolled
          ? "border-[#E7E7E0] bg-[#F7F6F2]/95 backdrop-blur-sm"
          : "border-transparent bg-[#F7F6F2]"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Wordmark */}
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded bg-[#17251F] font-display text-sm font-bold text-[#F7F6F2]">
            DH
          </span>
          <div className="leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-[#101B19]">
              digital heroes
            </span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#747A75]">
              Print & Fabrication
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          <div
            className="relative"
            onMouseEnter={() => setDropdownOpen(true)}
            onMouseLeave={() => setDropdownOpen(false)}
          >
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-1 text-sm font-medium text-[#17251F] hover:text-[#658B73]"
            >
              Products <ChevronDown className="h-4 w-4" />
            </button>
            {dropdownOpen && (
              <div className="absolute left-0 top-full w-64 rounded-lg border border-[#E7E7E0] bg-white p-2 shadow-lg">
                <Link
                  href="/products"
                  className="block rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#658B73] hover:bg-[#F7F6F2]"
                  onClick={() => setDropdownOpen(false)}
                >
                  All 6 Divisions
                </Link>
                {DIVISIONS.map((div) => (
                  <Link
                    key={div.slug}
                    href={`/products?division=${div.slug}`}
                    className="block rounded-md px-3 py-2 text-sm text-[#17251F] hover:bg-[#F7F6F2]"
                    onClick={() => setDropdownOpen(false)}
                  >
                    {div.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/gallery"
            className="text-sm font-medium text-[#17251F] hover:text-[#658B73]"
          >
            Our Work
          </Link>
          <Link
            href="/pricing"
            className="text-sm font-medium text-[#17251F] hover:text-[#658B73]"
          >
            Pricing
          </Link>
          <Link
            href="/about"
            className="text-sm font-medium text-[#17251F] hover:text-[#658B73]"
          >
            About
          </Link>
          <Link
            href="/contact"
            className="text-sm font-medium text-[#17251F] hover:text-[#658B73]"
          >
            Contact
          </Link>
        </nav>

        {/* Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && <NotificationBell />}
          <Link
            href="/checkout"
            aria-label="Order Draft"
            className="relative flex h-9 w-9 items-center justify-center rounded-md border border-[#E7E7E0] bg-white text-[#17251F] hover:border-[#17251F]"
          >
            <ShoppingBag className="h-4 w-4" />
            {item && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C78952] text-[10px] font-bold text-white">
                1
              </span>
            )}
          </Link>

          {isAdmin && (
            <Link
              href="/admin"
              className="rounded-md border border-[#C78952]/40 bg-[#C78952]/10 px-3 py-1.5 text-xs font-semibold text-[#7a4b21] hover:bg-[#C78952]/20"
            >
              Admin Console
            </Link>
          )}

          <Link
            href={isAuthenticated ? "/dashboard" : "/login"}
            className="px-3 py-2 text-sm font-medium text-[#17251F] hover:text-[#658B73]"
          >
            {isAuthenticated ? "Dashboard" : "Sign In"}
          </Link>

          <Link
            href="/products"
            className="inline-flex h-10 items-center justify-center rounded-md bg-[#17251F] px-4 text-sm font-medium text-[#F7F6F2] hover:bg-[#101B19]"
          >
            Start Your Order
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md p-2 text-[#17251F] md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E7E7E0] bg-white px-4 py-4 md:hidden">
          <div className="space-y-2">
            <Link
              href="/products"
              className="block rounded-md px-3 py-2 text-sm font-medium text-[#17251F]"
              onClick={() => setMobileOpen(false)}
            >
              All Products
            </Link>
            <Link
              href="/gallery"
              className="block rounded-md px-3 py-2 text-sm font-medium text-[#17251F]"
              onClick={() => setMobileOpen(false)}
            >
              Our Work
            </Link>
            <Link
              href="/pricing"
              className="block rounded-md px-3 py-2 text-sm font-medium text-[#17251F]"
              onClick={() => setMobileOpen(false)}
            >
              Pricing
            </Link>
            <Link
              href="/about"
              className="block rounded-md px-3 py-2 text-sm font-medium text-[#17251F]"
              onClick={() => setMobileOpen(false)}
            >
              About
            </Link>
            <Link
              href="/contact"
              className="block rounded-md px-3 py-2 text-sm font-medium text-[#17251F]"
              onClick={() => setMobileOpen(false)}
            >
              Contact
            </Link>
            <Link
              href="/track-order"
              className="block rounded-md px-3 py-2 text-sm font-medium text-[#17251F]"
              onClick={() => setMobileOpen(false)}
            >
              Track Order
            </Link>
            <div className="pt-2 flex flex-col gap-2">
              <Link
                href={isAuthenticated ? "/dashboard" : "/login"}
                className="inline-flex h-10 items-center justify-center rounded-md border border-[#E7E7E0] text-sm font-medium text-[#17251F]"
                onClick={() => setMobileOpen(false)}
              >
                {isAuthenticated ? "Dashboard" : "Sign In"}
              </Link>
              <Link
                href="/products"
                className="inline-flex h-10 items-center justify-center rounded-md bg-[#17251F] text-sm font-medium text-[#F7F6F2]"
                onClick={() => setMobileOpen(false)}
              >
                Start Your Order
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
