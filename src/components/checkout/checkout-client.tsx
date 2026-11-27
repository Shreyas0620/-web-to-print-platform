"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { useCart } from "@/components/providers/cart-provider";
import { Button, Card, Input, Badge } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/pricing/engine";
import type { PricingBreakdown } from "@/types/domain";
import { ShieldCheck, Lock } from "lucide-react";

export function CheckoutClient({
  isAdmin,
  defaultEmail,
  defaultFullName,
}: {
  isAdmin: boolean;
  defaultEmail: string;
  defaultFullName: string;
}) {
  const router = useRouter();
  const { item, clearCart } = useCart();

  const [pricing, setPricing] = useState<PricingBreakdown | null>(null);
  const [currencySymbol, setCurrencySymbol] = useState("₹");
  const [taxLabel, setTaxLabel] = useState("GST / VAT");
  const [loadingPrice, setLoadingPrice] = useState(false);

  const [fullName, setFullName] = useState(defaultFullName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country] = useState("India");
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "dev_test">("stripe");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!item?.configuration) return;
    setLoadingPrice(true);
    fetch("/api/pricing/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item.configuration),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.pricing) {
          setPricing(data.pricing);
          setCurrencySymbol(data.currency?.symbol || "₹");
          setTaxLabel(data.taxLabel || "GST / VAT");
        }
      })
      .catch(() => {})
      .finally(() => setLoadingPrice(false));
  }, [item]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: item.productId,
          designId: item.designId ?? null,
          uploadedFileId: item.uploadedFileId ?? null,
          variableDataJobId: item.variableDataJobId ?? null,
          configuration: item.configuration,
          billingDetails: {
            fullName,
            email,
            phone,
            company,
            addressLine1,
            city,
            state,
            postalCode,
            country,
          },
          shippingDetails: {
            fullName,
            phone,
            addressLine1,
            city,
            state,
            postalCode,
            country,
          },
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/login?redirect=/checkout&reason=checkout_auth_required");
          return;
        }
        setError(data.error || "Checkout failed.");
        return;
      }

      clearCart();
      window.location.href = data.checkoutUrl;
    } catch {
      setError("Network error during checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader isAuthenticated={true} isAdmin={isAdmin} />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold text-[#101B19]">
          Order Review & Secure Checkout
        </h1>

        {!item ? (
          <Card className="mt-8 p-10 text-center space-y-4">
            <p className="text-sm text-[#747A75]">
              Your order draft is empty. Configure a product first to proceed
              to checkout.
            </p>
            <Link
              href="/products"
              className="inline-flex h-10 items-center justify-center rounded-md bg-[#17251F] px-5 text-sm font-semibold text-white"
            >
              Browse Products
            </Link>
          </Card>
        ) : (
          <form
            onSubmit={handleCheckout}
            className="mt-8 grid gap-8 lg:grid-cols-12"
          >
            <div className="space-y-6 lg:col-span-7">
              <Card className="p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#101B19]">
                  1. Billing & Delivery Details
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    required
                    placeholder="Full Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                  <Input
                    required
                    type="email"
                    placeholder="Billing Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Input
                    required
                    placeholder="Phone Number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <Input
                    placeholder="Company Name (Optional)"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                  />
                </div>
                <Input
                  required
                  placeholder="Street Address"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    required
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                  <Input
                    required
                    placeholder="State"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                  <Input
                    required
                    placeholder="Postal Code"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                  />
                </div>
              </Card>

              <Card className="p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#101B19]">
                  2. Payment Method
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-center gap-3 rounded-md border p-3.5 text-sm ${
                      paymentMethod === "stripe"
                        ? "border-[#17251F] bg-[#F7F6F2]"
                        : "border-[#E7E7E0]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "stripe"}
                      onChange={() => setPaymentMethod("stripe")}
                    />
                    <div>
                      <div className="font-semibold text-[#101B19]">
                        Stripe Checkout
                      </div>
                      <div className="text-xs text-[#747A75]">
                        PCI-compliant card & UPI checkout
                      </div>
                    </div>
                  </label>
                  <label
                    className={`flex cursor-pointer items-center gap-3 rounded-md border p-3.5 text-sm ${
                      paymentMethod === "dev_test"
                        ? "border-[#17251F] bg-[#F7F6F2]"
                        : "border-[#E7E7E0]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "dev_test"}
                      onChange={() => setPaymentMethod("dev_test")}
                    />
                    <div>
                      <div className="font-semibold text-[#101B19]">
                        Dev Test Mode
                      </div>
                      <div className="text-xs text-[#747A75]">
                        Instant test order confirmation
                      </div>
                    </div>
                  </label>
                </div>
              </Card>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#101B19]">
                    Order Summary
                  </h2>
                  <Badge tone="sage">{item.divisionName}</Badge>
                </div>

                {item.previewDataUrl && (
                  <img
                    src={item.previewDataUrl}
                    alt="Artwork preview"
                    className="h-36 w-full rounded border border-[#E7E7E0] bg-[#F7F6F2] object-contain p-2"
                  />
                )}

                <div className="space-y-1.5 text-xs border-b border-[#E7E7E0] pb-4">
                  <div className="font-semibold text-sm text-[#101B19]">
                    {item.productName}
                  </div>
                  <div className="text-[#747A75]">
                    Dimensions: {item.configuration.widthMm} ×{" "}
                    {item.configuration.heightMm} mm ·{" "}
                    {item.configuration.orientation}
                  </div>
                  <div className="text-[#747A75]">
                    Material: {item.configuration.materialCode} · Qty:{" "}
                    {item.configuration.quantity}
                  </div>
                  <div className="text-[#747A75]">
                    Artwork: {item.artworkTitle || "Standard / Pending upload"}
                  </div>
                </div>

                {loadingPrice ? (
                  <p className="text-xs text-[#747A75]">
                    Recalculating server pricing...
                  </p>
                ) : pricing ? (
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#747A75]">Subtotal</span>
                      <span>
                        {formatMoney(pricing.subtotalBeforeDiscount, currencySymbol)}
                      </span>
                    </div>
                    {pricing.discountAmount > 0 && (
                      <div className="flex justify-between text-[#658B73]">
                        <span>Volume Discount ({pricing.discountPercent}%)</span>
                        <span>
                          -{formatMoney(pricing.discountAmount, currencySymbol)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#747A75]">
                        {taxLabel} ({Math.round(pricing.taxRate * 100)}%)
                      </span>
                      <span>{formatMoney(pricing.taxAmount, currencySymbol)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#E7E7E0] pt-3 font-display text-lg font-bold text-[#101B19]">
                      <span>Total Payable</span>
                      <span>{formatMoney(pricing.totalPayable, currencySymbol)}</span>
                    </div>
                  </div>
                ) : null}

                {error && <p className="text-xs text-red-700">{error}</p>}

                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting || loadingPrice}
                  className="w-full"
                >
                  <Lock className="h-4 w-4" />
                  {submitting ? "Creating Order..." : "Confirm & Pay"}
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#747A75]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#658B73]" />
                  Prices are recalculated &amp; verified on the server.
                </p>
              </Card>
            </div>
          </form>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
