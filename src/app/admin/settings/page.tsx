"use client";

import React, { useState } from "react";
import { Button, Card, Input } from "@/components/ui/primitives";

export default function AdminSettingsPage() {
  const [code, setCode] = useState("INR");
  const [symbol, setSymbol] = useState("₹");
  const [locale, setLocale] = useState("en-IN");
  const [taxLabel, setTaxLabel] = useState("GST / VAT");
  const [taxRate, setTaxRate] = useState(0.18);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currency: { code, symbol, locale },
        tax: { label: taxLabel, rate: Number(taxRate), inclusive_display: true },
      }),
    });
    if (res.ok) setSaved(true);
  };

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Business & Tax Settings
      </h1>
      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
                Currency Code
              </label>
              <Input value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
                Symbol
              </label>
              <Input value={symbol} onChange={(e) => setSymbol(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
                Locale
              </label>
              <Input value={locale} onChange={(e) => setLocale(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
                Tax Label
              </label>
              <Input
                value={taxLabel}
                onChange={(e) => setTaxLabel(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
                Tax Rate (0–1)
              </label>
              <Input
                type="number"
                step="0.01"
                min={0}
                max={1}
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
              />
            </div>
          </div>
          {saved && (
            <p className="text-xs font-semibold text-[#658B73]">
              Business settings updated.
            </p>
          )}
          <Button type="submit">Save Settings</Button>
        </form>
      </Card>
    </div>
  );
}
