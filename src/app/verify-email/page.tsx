"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, Input } from "@/components/ui/primitives";
import { SiteHeader } from "@/components/layout/site-header";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const status = searchParams.get("status");
  const reason = searchParams.get("reason");
  const next = searchParams.get("next");

  const isSuccess = status === "success";
  const loginHref = `/login?verified=1${
    next && next.startsWith("/") ? `&redirect=${encodeURIComponent(next)}` : ""
  }`;

  const [secondsLeft, setSecondsLeft] = useState(3);
  const [resendEmail, setResendEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");

  useEffect(() => {
    if (!isSuccess) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    const timer = setTimeout(() => {
      router.replace(loginHref);
    }, 3000);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [isSuccess, loginHref, router]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setResending(true);
    setResendMessage("");
    setResendError("");
    try {
      const supabase = createClient();
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("flow", "email_verification");
      if (next && next.startsWith("/")) {
        callbackUrl.searchParams.set("next", next);
      }

      const { error } = await supabase.auth.resend({
        type: "signup",
        email: resendEmail,
        options: {
          emailRedirectTo: callbackUrl.toString(),
        },
      });
      if (error) {
        setResendError(error.message);
        return;
      }
      setResendMessage(
        "A new verification email has been sent. Please check your inbox."
      );
    } catch {
      setResendError("Could not resend verification email.");
    } finally {
      setResending(false);
    }
  };

  if (isSuccess) {
    return (
      <Card className="w-full max-w-md p-8 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#658B73]/15 text-[#658B73]">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-[#101B19]">
            Email Verified Successfully!
          </h1>
          <p className="text-sm leading-relaxed text-[#747A75]">
            Your email address has been verified successfully. Your account is
            now ready. Please proceed to login to access your Digital Heroes
            account.
          </p>
        </div>
        <p className="text-xs font-medium text-[#658B73]">
          Redirecting to login in {secondsLeft}s...
        </p>
        <Link
          href={loginHref}
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#17251F] px-6 text-sm font-semibold text-[#F7F6F2] hover:bg-[#101B19]"
        >
          Proceed to Login
        </Link>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md p-8 space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700">
          <AlertCircle className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-xl font-bold text-[#101B19]">
            Email Verification Failed
          </h1>
          <p className="mt-1 text-sm text-[#747A75]">
            {reason ||
              "Your confirmation link is invalid or has expired. Request a new verification email below."}
          </p>
        </div>
      </div>

      <form onSubmit={handleResend} className="space-y-3 border-t border-[#E7E7E0] pt-4">
        <label className="block text-xs font-semibold uppercase text-[#747A75]">
          Resend Verification Email
        </label>
        <Input
          type="email"
          required
          value={resendEmail}
          onChange={(e) => setResendEmail(e.target.value)}
          placeholder="Enter your registered email"
        />
        {resendMessage && (
          <p className="text-xs font-medium text-[#658B73]">{resendMessage}</p>
        )}
        {resendError && <p className="text-xs text-red-700">{resendError}</p>}
        <Button type="submit" disabled={resending} className="w-full">
          <Mail className="h-4 w-4" />
          {resending ? "Sending..." : "Resend Verification Email"}
        </Button>
      </form>

      <div className="flex justify-between text-xs text-[#747A75]">
        <Link href="/register" className="font-semibold text-[#17251F] hover:underline">
          Register again
        </Link>
        <Link href="/login" className="font-semibold text-[#17251F] hover:underline">
          Go to Login
        </Link>
      </div>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Suspense fallback={<div className="text-sm text-[#747A75]">Verifying...</div>}>
          <VerifyEmailContent />
        </Suspense>
      </main>
    </div>
  );
}
