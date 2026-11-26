import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { productConfigSchema } from "@/lib/validation/schemas";
import { calculateOrderPricing, toMillimeters } from "@/lib/pricing/engine";
import { getBusinessPricingSettings } from "@/lib/catalog/queries";
import type { FinishingOption } from "@/types/domain";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = productConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product configuration", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const cfg = parsed.data;
    const widthMm = toMillimeters(cfg.widthMm, cfg.unit);
    const heightMm = toMillimeters(cfg.heightMm, cfg.unit);

    const supabase = await createClient();
    const { data: product, error } = await supabase
      .from("products")
      .select("*, materials:product_materials(*)")
      .eq("id", cfg.productId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .maybeSingle();

    if (error || !product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (
      widthMm < Number(product.min_width_mm) ||
      widthMm > Number(product.max_width_mm) ||
      heightMm < Number(product.min_height_mm) ||
      heightMm > Number(product.max_height_mm)
    ) {
      return NextResponse.json(
        {
          error: `Dimensions must be within ${product.min_width_mm}–${product.max_width_mm}mm (W) × ${product.min_height_mm}–${product.max_height_mm}mm (H).`,
        },
        { status: 400 }
      );
    }

    if (cfg.quantity < product.min_quantity || cfg.quantity > product.max_quantity) {
      return NextResponse.json(
        {
          error: `Quantity must be between ${product.min_quantity} and ${product.max_quantity}.`,
        },
        { status: 400 }
      );
    }

    const materials = (product.materials ?? []) as Array<{
      code: string;
      rate_per_sq_cm: number;
      is_active: boolean;
    }>;
    const material = materials.find(
      (m) => m.code === cfg.materialCode && m.is_active
    );
    if (!material) {
      return NextResponse.json({ error: "Invalid material selected" }, { status: 400 });
    }

    const finishingOptions = (product.finishing_options ?? []) as FinishingOption[];
    const finishingRates = cfg.finishingCodes.map((code) => {
      const found = finishingOptions.find((f) => f.code === code);
      return found ? Number(found.ratePerUnit) : 0;
    });

    const settings = await getBusinessPricingSettings();

    const breakdown = calculateOrderPricing({
      basePrice: Number(product.base_price),
      setupFee: Number(product.setup_fee),
      widthMm,
      heightMm,
      materialRatePerSqCm: Number(material.rate_per_sq_cm),
      quantity: cfg.quantity,
      finishingRatesPerUnit: finishingRates,
      discountTiers: settings.discountTiers,
      taxRate: settings.tax.rate,
    });

    return NextResponse.json({
      pricing: breakdown,
      currency: settings.currency,
      taxLabel: settings.tax.label,
    });
  } catch (err) {
    console.error("[api/pricing/calculate]", err);
    return NextResponse.json(
      { error: "Unable to calculate pricing" },
      { status: 500 }
    );
  }
}
