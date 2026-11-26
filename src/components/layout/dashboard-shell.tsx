"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Palette,
  Receipt,
  Settings,
  Users,
  BarChart3,
  Layers,
  HardDriveDownload,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CUSTOMER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/orders", label: "Orders", icon: Package },
  { href: "/dashboard/designs", label: "Saved Designs", icon: Palette },
  { href: "/dashboard/proofs", label: "Proofs", icon: FileCheck2 },
  { href: "/dashboard/invoices", label: "Invoices", icon: Receipt },
  { href: "/dashboard/profile", label: "Profile & Settings", icon: Settings },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: Package },
  { href: "/admin/production", label: "Production Pipeline", icon: FolderKanban },
  { href: "/admin/proofs", label: "Proofs", icon: FileCheck2 },
  { href: "/admin/files", label: "Production Files", icon: HardDriveDownload },
  { href: "/admin/products", label: "Products", icon: Layers },
  { href: "/admin/templates", label: "Templates", icon: Palette },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "Business Settings", icon: Settings },
];

export function DashboardShell({
  mode,
  userEmail,
  children,
}: {
  mode: "customer" | "admin";
  userEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = mode === "admin" ? ADMIN_NAV : CUSTOMER_NAV;

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex bg-[#F7F6F2]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E7E7E0] bg-white lg:flex lg:flex-col">
        <div className="flex h-16 items-center justify-between border-b border-[#E7E7E0] px-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded bg-[#17251F] font-display text-xs font-bold text-white">
              DH
            </span>
            <span className="font-display text-sm font-bold text-[#101B19]">
              {mode === "admin" ? "Production Admin" : "Customer Portal"}
            </span>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                item.href !== "/admin" &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#17251F] text-white"
                    : "text-[#747A75] hover:bg-[#F7F6F2] hover:text-[#17251F]"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#E7E7E0] p-4 space-y-3">
          <div className="truncate text-xs text-[#747A75]">{userEmail}</div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-md border border-[#E7E7E0] px-3 py-2 text-xs font-semibold text-[#17251F] hover:bg-[#F7F6F2] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-[#E7E7E0] bg-white px-4 lg:px-8">
          <button
            type="button"
            className="rounded p-2 text-[#17251F] lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle sidebar"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="text-xs font-semibold uppercase tracking-widest text-[#658B73]">
            {mode === "admin" ? "Digital Heroes · Production Console" : "Digital Heroes · Account"}
          </div>
          <Link
            href="/products"
            className="rounded-md bg-[#17251F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#101B19]"
          >
            New Order
          </Link>
        </header>

        {mobileOpen && (
          <div className="border-b border-[#E7E7E0] bg-white p-3 lg:hidden">
            <nav className="space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-[#17251F] hover:bg-[#F7F6F2]"
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-red-700"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </nav>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
