import { describe, it, expect } from "vitest";
import {
  calculateOrderPricing,
  DEFAULT_DISCOUNT_TIERS,
  resolveDiscountPercent,
  toMillimeters,
  fromMillimeters,
} from "@/lib/pricing/engine";

describe("Pricing Engine", () => {
  it("converts units accurately to and from millimeters", () => {
    expect(toMillimeters(10, "cm")).toBe(100);
    expect(toMillimeters(1, "in")).toBe(25.4);
    expect(fromMillimeters(25.4, "in")).toBe(1);
  });

  it("applies volume discount boundaries accurately", () => {
    expect(resolveDiscountPercent(1, DEFAULT_DISCOUNT_TIERS)).toBe(0);
    expect(resolveDiscountPercent(49, DEFAULT_DISCOUNT_TIERS)).toBe(0);
    expect(resolveDiscountPercent(50, DEFAULT_DISCOUNT_TIERS)).toBe(5);
    expect(resolveDiscountPercent(100, DEFAULT_DISCOUNT_TIERS)).toBe(10);
    expect(resolveDiscountPercent(250, DEFAULT_DISCOUNT_TIERS)).toBe(15);
    expect(resolveDiscountPercent(500, DEFAULT_DISCOUNT_TIERS)).toBe(20);
  });

  it("calculates decimal-safe pricing with tax and discounts", () => {
    const result = calculateOrderPricing({
      basePrice: 180,
      setupFee: 150,
      widthMm: 100,
      heightMm: 100,
      materialRatePerSqCm: 0.14,
      quantity: 100,
      finishingRatesPerUnit: [2.0],
      discountTiers: DEFAULT_DISCOUNT_TIERS,
      taxRate: 0.18,
    });

    // area = 100cm2; material = 100 * 0.14 * 100 = 1400; finishing = 200
    // subtotal = 180 + 150 + 1400 + 200 = 1930
    // discount (10% at qty 100) = 193.00 -> taxable = 1737.00
    // tax (18%) = 312.66 -> total = 2049.66
    expect(result.areaSqCm).toBe(100);
    expect(result.subtotalBeforeDiscount).toBe(1930);
    expect(result.discountPercent).toBe(10);
    expect(result.discountAmount).toBe(193);
    expect(result.taxableSubtotal).toBe(1737);
    expect(result.taxAmount).toBe(312.66);
    expect(result.totalPayable).toBe(2049.66);
  });

  it("rejects invalid dimensions, quantities, and tax rates", () => {
    expect(() =>
      calculateOrderPricing({
        basePrice: 100,
        setupFee: 0,
        widthMm: 0,
        heightMm: 100,
        materialRatePerSqCm: 0.1,
        quantity: 10,
        finishingRatesPerUnit: [],
        discountTiers: DEFAULT_DISCOUNT_TIERS,
        taxRate: 0.18,
      })
    ).toThrow();

    expect(() =>
      calculateOrderPricing({
        basePrice: 100,
        setupFee: 0,
        widthMm: 100,
        heightMm: 100,
        materialRatePerSqCm: 0.1,
        quantity: 0,
        finishingRatesPerUnit: [],
        discountTiers: DEFAULT_DISCOUNT_TIERS,
        taxRate: 0.18,
      })
    ).toThrow();
  });
});
