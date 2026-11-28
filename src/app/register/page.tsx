"use client";

import React, { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, Input } from "@/components/ui/primitives";
import { SiteHeader } from "@/components/layout/site-header";
import { mapAuthErrorMessage, registerFormSchema } from "@/lib/validation/auth";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";
  const reason = searchParams.get("reason");

  const submittingRef = useRef(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState("");
  const [error, setError] = useState("");

  const buildCallbackUrl = () => {
    const callbackUrl = new URL("/auth/callback", window.location.origin);
    callbackUrl.searchParams.set("flow", "email_verification");
    if (redirectTo && redirectTo !== "/dashboard") {
      callbackUrl.searchParams.set("next", redirectTo);
    }
    return callbackUrl.toString();
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setError("");
    const parsed = registerFormSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setError(firstIssue?.message || "Please check your registration details.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: authErr } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { full_name: parsed.data.fullName },
          emailRedirectTo: buildCallbackUrl(),
        },
      });
      if (authErr) {
        setError(mapAuthErrorMessage(authErr.message));
        return;
      }

      // Supabase returns empty identities array when email already exists and enumeration protection is on
      if (data.user && (!data.user.identities || data.user.identities.length === 0)) {
        setError(
          "An account with this email already exists. Please sign in instead."
        );
        return;
      }

      if (data.session) {
        router.push(redirectTo);
        router.refresh();
        return;
      }
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? mapAuthErrorMessage(err.message)
          : "Network connection error. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setResendMsg("");
    try {
      const supabase = createClient();
      const { error: resendErr } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: buildCallbackUrl() },
      });
      setResendMsg(
        resendErr
          ? mapAuthErrorMessage(resendErr.message)
          : "Verification email resent. Please check your inbox."
      );
    } catch {
      setResendMsg("Could not resend verification email.");
    } finally {
      setResending(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-8">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Create Customer Account
      </h1>
      <p className="mt-1 text-sm text-[#747A75]">
        Save artwork, approve proofs, and reorder in one click.
      </p>

      {reason === "checkout_auth_required" && (
        <div className="mt-4 rounded-md border border-[#C78952]/40 bg-[#C78952]/10 p-3 text-xs font-medium text-[#7a4b21]">
          Please sign in or create an account to continue with checkout.
        </div>
      )}

      {done ? (
        <div className="mt-6 space-y-4">
          <div
            role="status"
            className="rounded-md border border-[#658B73]/40 bg-[#658B73]/10 p-4 text-sm text-[#17251F]"
          >
            Account created successfully! Please check your email and verify
            your email address to activate your account.
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={resending}
            onClick={() => void handleResend()}
            className="w-full"
          >
            <Mail className="h-4 w-4" />
            {resending ? "Resending..." : "Resend Verification Email"}
          </Button>
          {resendMsg && (
            <p className="text-center text-xs text-[#658B73]">{resendMsg}</p>
          )}
        </div>
      ) : (
        <form onSubmit={handleRegister} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="reg-fullname"
              className="mb-1.5 block text-xs font-semibold uppercase text-[#747A75]"
            >
              Full Name
            </label>
            <Input
              id="reg-fullname"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Jordan Patel"
            />
          </div>
          <div>
            <label
              htmlFor="reg-email"
              className="mb-1.5 block text-xs font-semibold uppercase text-[#747A75]"
            >
              Email
            </label>
            <Input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jordan@company.com"
            />
          </div>
          <div>
            <label
              htmlFor="reg-password"
              className="mb-1.5 block text-xs font-semibold uppercase text-[#747A75]"
            >
              Password (min 8 chars, letter + number)
            </label>
            <div className="relative">
              <Input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pr-10"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#747A75] hover:text-[#17251F] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
          <div>
            <label
              htmlFor="reg-confirm-password"
              className="mb-1.5 block text-xs font-semibold uppercase text-[#747A75]"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Input
                id="reg-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="pr-10"
              />
              <button
                type="button"
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                onClick={() => setShowConfirmPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#747A75] hover:text-[#17251F] cursor-pointer"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Creating account..." : "Create Account"}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-xs text-[#747A75]">
        Already registered?{" "}
        <Link
          href={
            redirectTo !== "/dashboard"
              ? `/login?redirect=${encodeURIComponent(redirectTo)}${
                  reason ? `&reason=${encodeURIComponent(reason)}` : ""
                }`
              : "/login"
          }
          className="font-semibold text-[#17251F] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Suspense
          fallback={<div className="text-sm text-[#747A75]">Loading...</div>}
        >
          <RegisterForm />
        </Suspense>
      </main>
    </div>
  );
}
