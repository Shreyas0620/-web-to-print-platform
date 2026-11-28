"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, Input } from "@/components/ui/primitives";
import { SiteHeader } from "@/components/layout/site-header";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const explicitRedirect = searchParams.get("redirect");
  const reason = searchParams.get("reason");
  const verifiedParam = searchParams.get("verified");

  const [showVerifiedAlert, setShowVerifiedAlert] = useState(
    verifiedParam === "1"
  );

  useEffect(() => {
    if (verifiedParam !== "1") return;
    setShowVerifiedAlert(true);

    // Clean query param so page refresh does not re-show the notification
    try {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("verified");
      window.history.replaceState({}, "", cleanUrl.toString());
    } catch {
      // ignore
    }

    const timer = setTimeout(() => {
      setShowVerifiedAlert(false);
    }, 6000);
    return () => clearTimeout(timer);
  }, [verifiedParam]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      const { data: authData, error: authErr } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });
      if (authErr) {
        setError(authErr.message);
        return;
      }

      if (authData.user) {
        const prevCount = Number(authData.user.user_metadata?.login_count ?? 0);
        const isFirstLogin = prevCount === 0;
        await supabase.auth.updateUser({
          data: {
            login_count: prevCount + 1,
            is_first_session: isFirstLogin,
          },
        });
      }

      let targetRoute = explicitRedirect || "/dashboard";
      if (!explicitRedirect && authData.user) {
        const { data: roles } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", authData.user.id);
        const hasAdmin = roles?.some((r) => r.role === "admin");
        if (hasAdmin) {
          targetRoute = "/admin";
        }
      }

      router.push(targetRoute);
      router.refresh();
    } catch {
      setError("Unable to sign in. Check Supabase configuration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-8">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Sign In to Digital Heroes
      </h1>
      <p className="mt-1 text-sm text-[#747A75]">
        Access your saved designs, proofs, and order history.
      </p>

      {showVerifiedAlert && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Email verified successfully! Your account is ready. Please proceed
            with login.
          </span>
        </div>
      )}

      {reason === "checkout_auth_required" && (
        <div className="mt-4 rounded-md border border-[#C78952]/40 bg-[#C78952]/10 p-3 text-xs font-medium text-[#7a4b21]">
          Please sign in or create an account to continue with checkout.
        </div>
      )}

      <form onSubmit={handleLogin} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase text-[#747A75]">
            Email
          </label>
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="block text-xs font-semibold uppercase text-[#747A75]">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[#658B73] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>
        {error && <p className="text-xs text-red-700">{error}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Signing in..." : "Sign In"}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-[#747A75]">
        Don&apos;t have an account?{" "}
        <Link
          href={
            explicitRedirect
              ? `/register?redirect=${encodeURIComponent(explicitRedirect)}${
                  reason ? `&reason=${encodeURIComponent(reason)}` : ""
                }`
              : "/register"
          }
          className="font-semibold text-[#17251F] hover:underline"
        >
          Create account
        </Link>
      </p>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Suspense fallback={<div className="text-sm text-[#747A75]">Loading...</div>}>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
