"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Layers, Upload, ArrowRight, Info } from "lucide-react";
import { Button, Card, Badge, Input, Select } from "@/components/ui/primitives";
import {
  calculateOrderPricing,
  DEFAULT_DISCOUNT_TIERS,
  formatMoney,
  fromMillimeters,
  toMillimeters,
} from "@/lib/pricing/engine";
import { useCart } from "@/components/providers/cart-provider";
import type {
  CurrencyConfig,
  DimensionUnit,
  Product,
  TaxConfig,
  VolumeDiscountTier,
} from "@/types/domain";

interface ProductConfiguratorProps {
  product: Product;
  currency: CurrencyConfig;
  tax: TaxConfig;
  discountTiers: VolumeDiscountTier[];
}

export function ProductConfigurator({
  product,
  currency,
  tax,
  discountTiers,
}: ProductConfiguratorProps) {
  const router = useRouter();
  const { setItem } = useCart();

  const activeMaterials = (product.materials ?? []).filter((m) => m.is_active);
  const [unit, setUnit] = useState<DimensionUnit>("mm");
  const [widthInput, setWidthInput] = useState<number>(product.default_width_mm);
  const [heightInput, setHeightInput] = useState<number>(product.default_height_mm);
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    product.default_width_mm > product.default_height_mm ? "landscape" : "portrait"
  );
  const [materialCode, setMaterialCode] = useState<string>(
    activeMaterials[0]?.code ?? "standard"
  );
  const [quantity, setQuantity] = useState<number>(
    Math.max(product.min_quantity, 50)
  );
  const [finishingCodes, setFinishingCodes] = useState<string[]>([]);

  const widthMm = useMemo(() => toMillimeters(widthInput || 1, unit), [widthInput, unit]);
  const heightMm = useMemo(() => toMillimeters(heightInput || 1, unit), [heightInput, unit]);

  const dimensionError = useMemo(() => {
    if (
      widthMm < product.min_width_mm ||
      widthMm > product.max_width_mm ||
      heightMm < product.min_height_mm ||
      heightMm > product.max_height_mm
    ) {
      return `Dimensions must be within ${product.min_width_mm}–${product.max_width_mm}mm (W) × ${product.min_height_mm}–${product.max_height_mm}mm (H).`;
    }
    if (quantity < product.min_quantity || quantity > product.max_quantity) {
      return `Quantity must be between ${product.min_quantity} and ${product.max_quantity}.`;
    }
    return null;
  }, [widthMm, heightMm, quantity, product]);

  const selectedMaterial =
    activeMaterials.find((m) => m.code === materialCode) ?? activeMaterials[0];

  const pricing = useMemo(() => {
    if (dimensionError) return null;
    const finishingRates = finishingCodes.map((code) => {
      const f = (product.finishing_options ?? []).find((opt) => opt.code === code);
      return f ? Number(f.ratePerUnit) : 0;
    });
    return calculateOrderPricing({
      basePrice: Number(product.base_price),
      setupFee: Number(product.setup_fee),
      widthMm,
      heightMm,
      materialRatePerSqCm: Number(selectedMaterial?.rate_per_sq_cm ?? 0.15),
      quantity: Math.max(1, Math.floor(quantity)),
      finishingRatesPerUnit: finishingRates,
      discountTiers: discountTiers.length > 0 ? discountTiers : DEFAULT_DISCOUNT_TIERS,
      taxRate: tax.rate,
    });
  }, [
    dimensionError,
    finishingCodes,
    product,
    widthMm,
    heightMm,
    selectedMaterial,
    quantity,
    discountTiers,
    tax.rate,
  ]);

  const handleUnitChange = (nextUnit: DimensionUnit) => {
    setWidthInput(fromMillimeters(widthMm, nextUnit));
    setHeightInput(fromMillimeters(heightMm, nextUnit));
    setUnit(nextUnit);
  };

  const toggleFinishing = (code: string) => {
    setFinishingCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const persistDraftAndGo = (target: "designer" | "checkout") => {
    if (dimensionError || !pricing) return;
    setItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      divisionName: product.division?.name ?? "Print",
      configuration: {
        productId: product.id,
        widthMm,
        heightMm,
        unit: "mm",
        orientation,
        materialCode: selectedMaterial?.code ?? "standard",
        quantity,
        finishingCodes,
      },
      estimatedTotal: pricing.totalPayable,
    });
    if (target === "designer") {
      router.push(`/designer?product=${encodeURIComponent(product.slug)}`);
    } else {
      router.push("/checkout");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E7E7E0] pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#101B19]">
              Configure Specifications
            </h2>
            <p className="text-xs text-[#747A75]">
              Bleed: {product.bleed_mm}mm · Safe Margin: {product.safe_margin_mm}mm · {product.print_dpi} DPI
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-md border border-[#E7E7E0] bg-[#F7F6F2] p-1">
            {(["mm", "cm", "in"] as DimensionUnit[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => handleUnitChange(u)}
                className={`rounded px-2.5 py-1 text-xs font-semibold uppercase cursor-pointer ${
                  unit === u
                    ? "bg-[#17251F] text-white"
                    : "text-[#747A75] hover:text-[#17251F]"
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        {/* Dimensions */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Width ({unit})
            </label>
            <Input
              type="number"
              step="0.1"
              value={widthInput}
              onChange={(e) => setWidthInput(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Height ({unit})
            </label>
            <Input
              type="number"
              step="0.1"
              value={heightInput}
              onChange={(e) => setHeightInput(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Orientation
            </label>
            <Select
              value={orientation}
              onChange={(e) =>
                setOrientation(e.target.value as "portrait" | "landscape")
              }
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </Select>
          </div>
        </div>

        {/* Material & Quantity */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Material Stock
            </label>
            <Select
              value={materialCode}
              onChange={(e) => setMaterialCode(e.target.value)}
            >
              {activeMaterials.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.name} {m.thickness_mm ? `(${m.thickness_mm}mm)` : ""}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Quantity ({product.min_quantity}–{product.max_quantity})
            </label>
            <Input
              type="number"
              min={product.min_quantity}
              max={product.max_quantity}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            />
          </div>
        </div>

        {/* Finishing Options */}
        {(product.finishing_options ?? []).length > 0 && (
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Finishing & Add-ons
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              {product.finishing_options.map((opt) => {
                const checked = finishingCodes.includes(opt.code);
                return (
                  <label
                    key={opt.code}
                    className={`flex cursor-pointer items-center justify-between rounded-md border px-3 py-2.5 text-sm ${
                      checked
                        ? "border-[#17251F] bg-[#F7F6F2]"
                        : "border-[#E7E7E0] bg-white"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFinishing(opt.code)}
                        className="accent-[#17251F]"
                      />
                      {opt.label}
                    </span>
                    <span className="text-xs font-medium text-[#747A75]">
                      +{formatMoney(opt.ratePerUnit, currency.symbol, currency.locale)}/unit
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {dimensionError && (
          <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <Info className="h-4 w-4 shrink-0" />
            {dimensionError}
          </div>
        )}
      </Card>

      {/* Live Pricing Breakdown */}
      {pricing && (
        <Card className="p-6 bg-[#101B19] text-[#F7F6F2] border-[#101B19]">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-xs uppercase tracking-widest text-[#658B73]">
                Instant Estimate ({tax.label} Inclusive)
              </span>
              <div className="mt-1 font-display text-3xl font-bold">
                {formatMoney(pricing.totalPayable, currency.symbol, currency.locale)}
              </div>
              <p className="text-xs text-[#E7E7E0]/70">
                {formatMoney(pricing.unitPriceInclusive, currency.symbol, currency.locale)} per unit · {widthMm}×{heightMm}mm
              </p>
            </div>
            {pricing.discountPercent > 0 && (
              <Badge tone="copper">{pricing.discountPercent}% Volume Discount</Badge>
            )}
          </div>

          <div className="mt-5 space-y-1.5 border-t border-white/10 pt-4 text-xs text-[#E7E7E0]/80">
            <div className="flex justify-between">
              <span>Base & Setup</span>
              <span>{formatMoney(pricing.baseCost + pricing.setupFee, currency.symbol, currency.locale)}</span>
            </div>
            <div className="flex justify-between">
              <span>Material ({pricing.areaSqCm} cm² × {quantity} units)</span>
              <span>{formatMoney(pricing.materialCost, currency.symbol, currency.locale)}</span>
            </div>
            {pricing.finishingCost > 0 && (
              <div className="flex justify-between">
                <span>Finishing</span>
                <span>{formatMoney(pricing.finishingCost, currency.symbol, currency.locale)}</span>
              </div>
            )}
            {pricing.discountAmount > 0 && (
              <div className="flex justify-between text-[#658B73]">
                <span>Volume Discount ({pricing.discountPercent}%)</span>
                <span>-{formatMoney(pricing.discountAmount, currency.symbol, currency.locale)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>{tax.label} ({Math.round(pricing.taxRate * 100)}%)</span>
              <span>{formatMoney(pricing.taxAmount, currency.symbol, currency.locale)}</span>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => persistDraftAndGo("designer")}
              className="w-full"
            >
              <Layers className="h-4 w-4" /> Design in Browser
            </Button>
            <Button
              type="button"
              variant="highlight"
              size="lg"
              onClick={() => persistDraftAndGo("checkout")}
              className="w-full"
            >
              <Upload className="h-4 w-4" /> Upload & Checkout{" "}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
