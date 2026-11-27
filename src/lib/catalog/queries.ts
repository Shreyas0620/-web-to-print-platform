import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_DISCOUNT_TIERS } from "@/lib/pricing/engine";
import type {
  CurrencyConfig,
  Division,
  Product,
  TaxConfig,
  VolumeDiscountTier,
} from "@/types/domain";

export interface BusinessPricingSettings {
  currency: CurrencyConfig;
  tax: TaxConfig;
  discountTiers: VolumeDiscountTier[];
}

export const DEFAULT_BUSINESS_SETTINGS: BusinessPricingSettings = {
  currency: { code: "INR", symbol: "₹", locale: "en-IN" },
  tax: { label: "GST / VAT", rate: 0.18, inclusive_display: true },
  discountTiers: DEFAULT_DISCOUNT_TIERS,
};

function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export const getDivisions = cache(async (): Promise<Division[]> => {
  if (!hasSupabaseConfig()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("divisions")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("[getDivisions]", error.message);
    return [];
  }
  return (data ?? []) as Division[];
});

export async function getProducts(
  divisionSlug?: string,
  page = 1,
  pageSize = 12
): Promise<Product[]> {
  if (!hasSupabaseConfig()) return [];
  const supabase = await createClient();

  let query = supabase
    .from("products")
    .select(
      `
      *,
      division:divisions(*),
      materials:product_materials(*)
    `
    )
    .eq("is_active", true)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (divisionSlug) {
    const { data: div } = await supabase
      .from("divisions")
      .select("id")
      .eq("slug", divisionSlug)
      .maybeSingle();
    if (div?.id) {
      query = query.eq("division_id", div.id);
    }
  }

  const from = Math.max(0, (page - 1) * pageSize);
  const to = from + pageSize - 1;
  const { data, error } = await query.range(from, to);
  if (error) {
    console.error("[getProducts]", error.message);
    return [];
  }
  return (data ?? []) as unknown as Product[];
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!hasSupabaseConfig()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      `
      *,
      division:divisions(*),
      materials:product_materials(*)
    `
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) {
    return null;
  }
  return data as unknown as Product;
}

export const getBusinessPricingSettings = cache(
  async (): Promise<BusinessPricingSettings> => {
    if (!hasSupabaseConfig()) return DEFAULT_BUSINESS_SETTINGS;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("business_settings")
      .select("setting_key, setting_value")
      .in("setting_key", [
        "currency_config",
        "tax_config",
        "volume_discount_tiers",
      ]);

    if (error || !data) {
      return DEFAULT_BUSINESS_SETTINGS;
    }

    const map = new Map(data.map((r) => [r.setting_key, r.setting_value]));
    return {
      currency:
        (map.get("currency_config") as CurrencyConfig) ??
        DEFAULT_BUSINESS_SETTINGS.currency,
      tax:
        (map.get("tax_config") as TaxConfig) ?? DEFAULT_BUSINESS_SETTINGS.tax,
      discountTiers:
        (map.get("volume_discount_tiers") as VolumeDiscountTier[]) ??
        DEFAULT_BUSINESS_SETTINGS.discountTiers,
    };
  }
);

export async function getGalleryItems(featuredOnly = false) {
  if (!hasSupabaseConfig()) return [];
  const supabase = await createClient();
  let query = supabase
    .from("gallery_items")
    .select("*, division:divisions(name, slug)")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (featuredOnly) {
    query = query.eq("is_featured", true);
  }

  const { data, error } = await query;
  if (error) {
    console.error("[getGalleryItems]", error.message);
    return [];
  }
  return data ?? [];
}

export async function getGalleryItemBySlug(slug: string) {
  if (!hasSupabaseConfig()) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("gallery_items")
    .select("*, division:divisions(name, slug)")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  return data ?? null;
}
