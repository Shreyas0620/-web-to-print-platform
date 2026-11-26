import Decimal from "decimal.js";
import type {
  DimensionUnit,
  PricingBreakdown,
  PricingInput,
  VolumeDiscountTier,
} from "@/types/domain";

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export const DEFAULT_DISCOUNT_TIERS: VolumeDiscountTier[] = [
  { min_quantity: 1, max_quantity: 49, discount_percent: 0 },
  { min_quantity: 50, max_quantity: 99, discount_percent: 5 },
  { min_quantity: 100, max_quantity: 249, discount_percent: 10 },
  { min_quantity: 250, max_quantity: 499, discount_percent: 15 },
  { min_quantity: 500, max_quantity: null, discount_percent: 20 },
];

export function toMillimeters(value: number, unit: DimensionUnit): number {
  const d = new Decimal(value);
  switch (unit) {
    case "mm":
      return d.toDecimalPlaces(2).toNumber();
    case "cm":
      return d.mul(10).toDecimalPlaces(2).toNumber();
    case "in":
      return d.mul(25.4).toDecimalPlaces(2).toNumber();
  }
}

export function fromMillimeters(mm: number, unit: DimensionUnit): number {
  const d = new Decimal(mm);
  switch (unit) {
    case "mm":
      return d.toDecimalPlaces(2).toNumber();
    case "cm":
      return d.div(10).toDecimalPlaces(2).toNumber();
    case "in":
      return d.div(25.4).toDecimalPlaces(2).toNumber();
  }
}

export function resolveDiscountPercent(
  quantity: number,
  tiers: VolumeDiscountTier[]
): number {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Quantity must be a positive integer.");
  }

  const sorted = [...tiers].sort((a, b) => b.min_quantity - a.min_quantity);
  for (const tier of sorted) {
    const meetsMin = quantity >= tier.min_quantity;
    const meetsMax =
      tier.max_quantity === null || quantity <= tier.max_quantity;
    if (meetsMin && meetsMax) {
      return tier.discount_percent;
    }
  }
  return 0;
}

/**
 * Decimal-safe server-side pricing calculation.
 * Formula:
 *   areaSqCm = (widthMm * heightMm) / 100
 *   materialCost = areaSqCm * materialRatePerSqCm * quantity
 *   finishingCost = sum(finishingRatesPerUnit) * quantity
 *   subtotalBeforeDiscount = basePrice + setupFee + materialCost + finishingCost
 *   discountAmount = subtotalBeforeDiscount * (discountPercent / 100)
 *   taxableSubtotal = subtotalBeforeDiscount - discountAmount
 *   taxAmount = taxableSubtotal * taxRate
 *   totalPayable = taxableSubtotal + taxAmount
 */
export function calculateOrderPricing(input: PricingInput): PricingBreakdown {
  if (input.widthMm <= 0 || input.heightMm <= 0) {
    throw new Error("Dimensions must be greater than zero.");
  }
  if (!Number.isInteger(input.quantity) || input.quantity < 1) {
    throw new Error("Quantity must be at least 1.");
  }
  if (input.basePrice < 0 || input.setupFee < 0 || input.materialRatePerSqCm < 0) {
    throw new Error("Pricing rates cannot be negative.");
  }
  if (input.taxRate < 0 || input.taxRate > 1) {
    throw new Error("Tax rate must be between 0 and 1.");
  }

  const width = new Decimal(input.widthMm);
  const height = new Decimal(input.heightMm);
  const qty = new Decimal(input.quantity);
  const basePrice = new Decimal(input.basePrice);
  const setupFee = new Decimal(input.setupFee);
  const materialRate = new Decimal(input.materialRatePerSqCm);
  const taxRate = new Decimal(input.taxRate);

  const areaSqCm = width.mul(height).div(100);
  const materialCost = areaSqCm.mul(materialRate).mul(qty);

  const finishingPerUnit = input.finishingRatesPerUnit.reduce(
    (acc, rate) => acc.plus(new Decimal(Math.max(0, rate))),
    new Decimal(0)
  );
  const finishingCost = finishingPerUnit.mul(qty);

  const subtotalBeforeDiscount = basePrice
    .plus(setupFee)
    .plus(materialCost)
    .plus(finishingCost);

  const discountPercent = resolveDiscountPercent(
    input.quantity,
    input.discountTiers.length > 0 ? input.discountTiers : DEFAULT_DISCOUNT_TIERS
  );
  const discountAmount = subtotalBeforeDiscount
    .mul(discountPercent)
    .div(100)
    .toDecimalPlaces(2);

  const taxableSubtotal = subtotalBeforeDiscount
    .minus(discountAmount)
    .toDecimalPlaces(2);

  const taxAmount = taxableSubtotal.mul(taxRate).toDecimalPlaces(2);
  const totalPayable = taxableSubtotal.plus(taxAmount).toDecimalPlaces(2);

  const unitPriceExclusive = taxableSubtotal.div(qty).toDecimalPlaces(2);
  const unitPriceInclusive = totalPayable.div(qty).toDecimalPlaces(2);

  return {
    areaSqCm: areaSqCm.toDecimalPlaces(2).toNumber(),
    baseCost: basePrice.toDecimalPlaces(2).toNumber(),
    materialCost: materialCost.toDecimalPlaces(2).toNumber(),
    finishingCost: finishingCost.toDecimalPlaces(2).toNumber(),
    setupFee: setupFee.toDecimalPlaces(2).toNumber(),
    subtotalBeforeDiscount: subtotalBeforeDiscount.toDecimalPlaces(2).toNumber(),
    discountPercent,
    discountAmount: discountAmount.toNumber(),
    taxableSubtotal: taxableSubtotal.toNumber(),
    taxRate: taxRate.toNumber(),
    taxAmount: taxAmount.toNumber(),
    totalPayable: totalPayable.toNumber(),
    unitPriceInclusive: unitPriceInclusive.toNumber(),
    unitPriceExclusive: unitPriceExclusive.toNumber(),
  };
}

export function formatMoney(
  amount: number,
  symbol = "₹",
  locale = "en-IN"
): string {
  return `${symbol}${new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}
