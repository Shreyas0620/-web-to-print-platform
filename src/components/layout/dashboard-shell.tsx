"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeftRight,
  BarChart3,
  FileCheck2,
  FolderKanban,
  HardDriveDownload,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Palette,
  Receipt,
  Settings,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/layout/notification-bell";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CUSTOMER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/orders", label: "My Orders", icon: Package },
  { href: "/dashboard/designs", label: "Saved Designs", icon: Palette },
  { href: "/dashboard/proofs", label: "My Proofs", icon: FileCheck2 },
  { href: "/dashboard/invoices", label: "Invoices", icon: Receipt },
  { href: "/dashboard/profile", label: "Profile & Settings", icon: Settings },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Admin Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "All Orders", icon: Package },
  { href: "/admin/production", label: "Production Pipeline", icon: FolderKanban },
  { href: "/admin/proofs", label: "Proof Queue", icon: FileCheck2 },
  { href: "/admin/files", label: "Production Files", icon: HardDriveDownload },
  { href: "/admin/products", label: "Products", icon: Layers },
  { href: "/admin/templates", label: "Templates", icon: Palette },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/analytics", label: "Business Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "Business Settings", icon: Settings },
  { href: "/admin/profile", label: "My Profile", icon: UserCheck },
];

export function DashboardShell({
  mode,
  userEmail,
  isAdmin = false,
  children,
}: {
  mode: "customer" | "admin";
  userEmail: string;
  isAdmin?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdminMode = mode === "admin";
  const navItems = isAdminMode ? ADMIN_NAV : CUSTOMER_NAV;

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    try {
      sessionStorage.removeItem("dh_active_order_draft");
    } catch {
      // ignore
    }
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex bg-[#F7F6F2]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden w-64 shrink-0 border-r lg:flex lg:flex-col",
          isAdminMode
            ? "border-white/10 bg-[#101B19] text-[#F7F6F2]"
            : "border-[#E7E7E0] bg-white text-[#17251F]"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center justify-between border-b px-5",
            isAdminMode ? "border-white/10" : "border-[#E7E7E0]"
          )}
        >
          <Link href="/" className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded font-display text-xs font-bold",
                isAdminMode
                  ? "bg-[#C78952] text-white"
                  : "bg-[#17251F] text-white"
              )}
            >
              DH
            </span>
            <span className="font-display text-sm font-bold">
              {isAdminMode ? "Production Admin" : "Customer Portal"}
            </span>
          </Link>
          {isAdminMode && (
            <span className="rounded bg-[#C78952]/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C78952]">
              Admin
            </span>
          )}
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
                  isAdminMode
                    ? active
                      ? "bg-[#658B73] text-white"
                      : "text-[#E7E7E0]/75 hover:bg-white/10 hover:text-white"
                    : active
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

        <div
          className={cn(
            "border-t p-4 space-y-2.5",
            isAdminMode ? "border-white/10" : "border-[#E7E7E0]"
          )}
        >
          {isAdmin && (
            <Link
              href={isAdminMode ? "/dashboard" : "/admin"}
              className={cn(
                "flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition-colors",
                isAdminMode
                  ? "border border-white/20 text-[#F7F6F2] hover:bg-white/10"
                  : "border border-[#C78952]/40 bg-[#C78952]/10 text-[#7a4b21] hover:bg-[#C78952]/20"
              )}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {isAdminMode ? "Switch to Customer View" : "Switch to Admin Console"}
            </Link>
          )}
          <div
            className={cn(
              "truncate text-xs",
              isAdminMode ? "text-[#E7E7E0]/60" : "text-[#747A75]"
            )}
          >
            {userEmail}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              "flex w-full items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold cursor-pointer",
              isAdminMode
                ? "border-white/15 text-[#F7F6F2] hover:bg-white/10"
                : "border-[#E7E7E0] text-[#17251F] hover:bg-[#F7F6F2]"
            )}
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className={cn(
            "flex h-16 items-center justify-between border-b px-4 lg:px-8",
            isAdminMode
              ? "border-[#E7E7E0] bg-[#17251F] text-[#F7F6F2]"
              : "border-[#E7E7E0] bg-white text-[#17251F]"
          )}
        >
          <button
            type="button"
            className="rounded p-2 lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle sidebar"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest">
            {isAdminMode ? (
              <>
                <ShieldAlert className="h-4 w-4 text-[#C78952]" />
                <span className="text-[#C78952]">
                  Digital Heroes · Internal Production Console
                </span>
              </>
            ) : (
              <span className="text-[#658B73]">
                Digital Heroes · Customer Portal
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell dark={isAdminMode} />
            {isAdmin && (
              <Link
                href={isAdminMode ? "/dashboard" : "/admin"}
                className={cn(
                  "hidden sm:inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold",
                  isAdminMode
                    ? "border border-white/25 text-white hover:bg-white/10"
                    : "border border-[#C78952]/50 bg-[#C78952]/10 text-[#7a4b21] hover:bg-[#C78952]/20"
                )}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                {isAdminMode ? "Customer Portal" : "Admin Console"}
              </Link>
            )}
            <Link
              href={isAdminMode ? "/admin/products/new" : "/products"}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-xs font-semibold",
                isAdminMode
                  ? "bg-[#C78952] text-white hover:bg-[#b37844]"
                  : "bg-[#17251F] text-white hover:bg-[#101B19]"
              )}
            >
              {isAdminMode ? "+ New Product" : "New Order"}
            </Link>
          </div>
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
              {isAdmin && (
                <Link
                  href={isAdminMode ? "/dashboard" : "/admin"}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-semibold text-[#C78952]"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                  {isAdminMode ? "Switch to Customer Portal" : "Switch to Admin Console"}
                </Link>
              )}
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
