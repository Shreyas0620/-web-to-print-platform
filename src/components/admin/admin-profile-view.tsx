"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  LogOut,
  Mail,
  ShieldCheck,
  User,
  AlertTriangle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Badge, Button, Card } from "@/components/ui/primitives";
import type { AppRole } from "@/types/domain";

interface AdminProfileProps {
  fullName: string;
  email: string;
  roles: AppRole[];
  isActive: boolean;
  createdAt: string | null;
  companyName: string | null;
  phone: string | null;
}

export function AdminProfileView({
  fullName,
  email,
  roles,
  isActive,
  createdAt,
  companyName,
  phone,
}: AdminProfileProps) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    setLoggingOut(true);
    setError("");
    try {
      const supabase = createClient();
      const { error: signOutErr } = await supabase.auth.signOut();
      if (signOutErr) {
        setError(signOutErr.message);
        setLoggingOut(false);
        return;
      }

      try {
        sessionStorage.removeItem("dh_active_order_draft");
      } catch {
        // ignore storage errors
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setError("Failed to sign out. Please try again.");
      setLoggingOut(false);
    }
  };

  const formattedCreatedAt = createdAt
    ? new Date(createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Unavailable";

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101B19]">
            Admin Profile
          </h1>
          <p className="text-sm text-[#747A75]">
            Authenticated administrator account details and session controls.
          </p>
        </div>
        <Button
          type="button"
          variant="danger"
          onClick={() => setConfirmOpen(true)}
          disabled={loggingOut}
        >
          <LogOut className="h-4 w-4" /> Log Out
        </Button>
      </div>

      {/* Primary Identity Card */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7E7E0] pb-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#101B19] text-[#F7F6F2]">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#101B19]">
                {fullName || "Administrator"}
              </h2>
              <p className="flex items-center gap-1.5 text-sm text-[#747A75]">
                <Mail className="h-3.5 w-3.5" />
                {email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="copper">
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
              Administrator
            </Badge>
            {roles.includes("customer") && (
              <Badge tone="neutral">Customer Access</Badge>
            )}
          </div>
        </div>

        {/* Account Information Grid */}
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Full Name
            </span>
            <p className="mt-1 text-sm font-medium text-[#101B19]">
              {fullName || "Not provided"}
            </p>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Email Address
            </span>
            <p className="mt-1 text-sm font-medium text-[#101B19]">{email}</p>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Account Status
            </span>
            <div className="mt-1">
              <Badge tone={isActive ? "sage" : "danger"}>
                {isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Account Created
            </span>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[#101B19]">
              <Calendar className="h-3.5 w-3.5 text-[#658B73]" />
              {formattedCreatedAt}
            </p>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Company / Organization
            </span>
            <p className="mt-1 text-sm font-medium text-[#101B19]">
              {companyName || "Not provided"}
            </p>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Phone
            </span>
            <p className="mt-1 text-sm font-medium text-[#101B19]">
              {phone || "Not provided"}
            </p>
          </div>
        </div>
      </Card>

      {/* Security Notice */}
      <Card className="p-5 bg-[#F7F6F2] text-xs text-[#747A75]">
        Role permissions are managed strictly on the server via{" "}
        <code>user_roles</code> and Row Level Security. Roles cannot be modified
        from this profile view.
      </Card>

      {/* Logout Confirmation Dialog */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <Card className="w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3
                  id="logout-confirm-title"
                  className="font-display text-lg font-bold text-[#101B19]"
                >
                  Confirm Log Out
                </h3>
                <p className="mt-1 text-sm text-[#747A75]">
                  Are you sure you want to log out of the Production Admin
                  console? You will need to sign in again to access{" "}
                  <code>/admin</code>.
                </p>
              </div>
            </div>

            {error && <p className="text-xs text-red-700">{error}</p>}

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={loggingOut}
                onClick={() => setConfirmOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? "Logging out..." : "Yes, Log Out"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
