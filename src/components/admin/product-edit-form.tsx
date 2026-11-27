"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input, Badge } from "@/components/ui/primitives";

interface EditableProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  base_price: number;
  setup_fee: number;
  min_width_mm: number;
  max_width_mm: number;
  min_height_mm: number;
  max_height_mm: number;
  min_quantity: number;
  max_quantity: number;
  bleed_mm: number;
  safe_margin_mm: number;
  print_dpi: number;
  supports_variable_data: boolean;
  is_active: boolean;
}

export function ProductEditForm({ product }: { product: EditableProduct }) {
  const router = useRouter();
  const [name, setName] = useState(product.name);
  const [description, setDescription] = useState(product.description);
  const [basePrice, setBasePrice] = useState(Number(product.base_price));
  const [setupFee, setSetupFee] = useState(Number(product.setup_fee));
  const [minWidthMm, setMinWidthMm] = useState(Number(product.min_width_mm));
  const [maxWidthMm, setMaxWidthMm] = useState(Number(product.max_width_mm));
  const [minHeightMm, setMinHeightMm] = useState(Number(product.min_height_mm));
  const [maxHeightMm, setMaxHeightMm] = useState(Number(product.max_height_mm));
  const [minQuantity, setMinQuantity] = useState(Number(product.min_quantity));
  const [maxQuantity, setMaxQuantity] = useState(Number(product.max_quantity));
  const [bleedMm, setBleedMm] = useState(Number(product.bleed_mm));
  const [safeMarginMm, setSafeMarginMm] = useState(Number(product.safe_margin_mm));
  const [printDpi, setPrintDpi] = useState(Number(product.print_dpi));
  const [supportsVariableData, setSupportsVariableData] = useState(
    product.supports_variable_data
  );
  const [isActive, setIsActive] = useState(product.is_active);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const saveProduct = async (nextActive = isActive) => {
    setSaving(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          basePrice,
          setupFee,
          minWidthMm,
          maxWidthMm,
          minHeightMm,
          maxHeightMm,
          minQuantity,
          maxQuantity,
          bleedMm,
          safeMarginMm,
          printDpi,
          supportsVariableData,
          isActive: nextActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Failed to update product.");
        return;
      }
      setIsActive(nextActive);
      setMsg("Product saved.");
      router.refresh();
    } catch {
      setErr("Network error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-center justify-between border-b border-[#E7E7E0] pb-4">
        <div>
          <span className="font-mono text-xs text-[#747A75]">{product.slug}</span>
          <div className="mt-1 flex items-center gap-2">
            <Badge tone={isActive ? "sage" : "neutral"}>
              {isActive ? "Active in Storefront" : "Deactivated"}
            </Badge>
          </div>
        </div>
        <Button
          type="button"
          variant={isActive ? "outline" : "secondary"}
          size="sm"
          disabled={saving}
          onClick={() => void saveProduct(!isActive)}
        >
          {isActive ? "Deactivate Product" : "Reactivate Product"}
        </Button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void saveProduct(isActive);
        }}
        className="space-y-4"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
            Product Name
          </label>
          <Input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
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
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Base Price
            </label>
            <Input
              type="number"
              step="0.01"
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
              step="0.01"
              value={setupFee}
              onChange={(e) => setSetupFee(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Print DPI
            </label>
            <Input
              type="number"
              value={printDpi}
              onChange={(e) => setPrintDpi(Number(e.target.value))}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Min W (mm)
            </label>
            <Input
              type="number"
              value={minWidthMm}
              onChange={(e) => setMinWidthMm(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Max W (mm)
            </label>
            <Input
              type="number"
              value={maxWidthMm}
              onChange={(e) => setMaxWidthMm(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Min H (mm)
            </label>
            <Input
              type="number"
              value={minHeightMm}
              onChange={(e) => setMinHeightMm(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Max H (mm)
            </label>
            <Input
              type="number"
              value={maxHeightMm}
              onChange={(e) => setMaxHeightMm(Number(e.target.value))}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Min Qty
            </label>
            <Input
              type="number"
              value={minQuantity}
              onChange={(e) => setMinQuantity(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Max Qty
            </label>
            <Input
              type="number"
              value={maxQuantity}
              onChange={(e) => setMaxQuantity(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Bleed (mm)
            </label>
            <Input
              type="number"
              step="0.1"
              value={bleedMm}
              onChange={(e) => setBleedMm(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Safe Margin (mm)
            </label>
            <Input
              type="number"
              step="0.1"
              value={safeMarginMm}
              onChange={(e) => setSafeMarginMm(Number(e.target.value))}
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

        {msg && <p className="text-xs font-semibold text-[#658B73]">{msg}</p>}
        {err && <p className="text-xs font-semibold text-red-700">{err}</p>}

        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Product Changes"}
        </Button>
      </form>
    </Card>
  );
}
