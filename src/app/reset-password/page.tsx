"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, Input } from "@/components/ui/primitives";
import { SiteHeader } from "@/components/layout/site-header";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(err.message);
        return;
      }
      router.push("/dashboard");
    } catch {
      setError("Failed to update password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-8">
          <h1 className="font-display text-2xl font-bold text-[#101B19]">
            Set New Password
          </h1>
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <Input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
            />
            {error && <p className="text-xs text-red-700">{error}</p>}
            <Button type="submit" disabled={saving} className="w-full">
              {saving ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </Card>
      </main>
    </div>
  );
}
