"use client";

import React, { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, Input } from "@/components/ui/primitives";
import { SiteHeader } from "@/components/layout/site-header";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (err) {
        setError(err.message);
        return;
      }
      setSent(true);
    } catch {
      setError("Could not send reset email.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-8">
          <h1 className="font-display text-2xl font-bold text-[#101B19]">
            Recover Password
          </h1>
          <p className="mt-1 text-sm text-[#747A75]">
            We&apos;ll send a secure password reset link to your email.
          </p>

          {sent ? (
            <div className="mt-6 rounded-md border border-[#658B73]/40 bg-[#658B73]/10 p-4 text-sm text-[#17251F]">
              Reset instructions sent to <strong>{email}</strong>.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
              {error && <p className="text-xs text-red-700">{error}</p>}
              <Button type="submit" className="w-full">
                Send Reset Link
              </Button>
            </form>
          )}
          <p className="mt-6 text-center text-xs text-[#747A75]">
            <Link href="/login" className="font-semibold text-[#17251F] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
