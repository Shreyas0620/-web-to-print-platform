"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input } from "@/components/ui/primitives";

const DIVISIONS = [
  { id: "11111111-1111-4111-8111-111111111101", name: "Labels & Stickers" },
  { id: "11111111-1111-4111-8111-111111111102", name: "Race & Event Numbers" },
  { id: "11111111-1111-4111-8111-111111111103", name: "MTB Boards" },
  { id: "11111111-1111-4111-8111-111111111104", name: "Stamps" },
  { id: "11111111-1111-4111-8111-111111111105", name: "Trophies" },
  { id: "11111111-1111-4111-8111-111111111106", name: "Laser-Cut Work" },
];

export default function AdminNewProductPage() {
  const router = useRouter();
  const [divisionId, setDivisionId] = useState(DIVISIONS[0].id);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState(250);
  const [setupFee, setSetupFee] = useState(150);
  const [supportsVariableData, setSupportsVariableData] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          divisionId,
          name,
          slug,
          description,
          basePrice: Number(basePrice),
          setupFee: Number(setupFee),
          supportsVariableData,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create product.");
        return;
      }
      router.push("/admin/products");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Create Parameter-Driven Product
      </h1>
      <Card className="p-6">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Division
            </label>
            <select
              value={divisionId}
              onChange={(e) => setDivisionId(e.target.value)}
              className="flex h-10 w-full rounded-md border border-[#E7E7E0] bg-white px-3 text-sm"
            >
              {DIVISIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
                Product Name
              </label>
              <Input
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/(^-|-$)/g, "")
                  );
                }}
                placeholder="Waterproof Asset Tag"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
                URL Slug
              </label>
              <Input
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="waterproof-asset-tag"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Description
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-[#E7E7E0] p-3 text-sm"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
                Base Price
              </label>
              <Input
                type="number"
                value={basePrice}
                onChange={(e) => setBasePrice(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
                Setup Fee
              </label>
              <Input
                type="number"
                value={setupFee}
                onChange={(e) => setSetupFee(Number(e.target.value))}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={supportsVariableData}
              onChange={(e) => setSupportsVariableData(e.target.checked)}
            />
            Supports CSV Variable-Data Merge
          </label>
          {error && <p className="text-xs text-red-700">{error}</p>}
          <Button type="submit" disabled={saving}>
            {saving ? "Creating..." : "Create Product"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
