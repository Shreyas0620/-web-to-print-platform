import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { calculateOrderPricing } from "@/lib/pricing/engine";
import { getBusinessPricingSettings } from "@/lib/catalog/queries";
import { createPaymentCheckoutSession } from "@/lib/payments/provider";
import type { FinishingOption } from "@/types/domain";

/**
 * One-click reorder:
 * - Verifies ownership
 * - Revalidates product availability
 * - Recalculates current pricing (never reuses outdated prices or old payment)
 * - Creates a new order and payment session
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: oldOrder } = await admin
      .from("orders")
      .select("*, items:order_items(*)")
      .eq("id", id)
      .eq("customer_id", session.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (!oldOrder || !oldOrder.items || oldOrder.items.length === 0) {
      return NextResponse.json({ error: "Original order not found" }, { status: 404 });
    }

    const item = oldOrder.items[0];
    const cfg = item.configuration_snapshot as {
      widthMm: number;
      heightMm: number;
      materialCode: string;
      quantity: number;
      finishingCodes?: string[];
    };

    const { data: product } = await admin
      .from("products")
      .select("*, division:divisions(*), materials:product_materials(*)")
      .eq("id", item.product_id)
      .eq("is_active", true)
      .is("deleted_at", null)
      .maybeSingle();

    if (!product) {
      return NextResponse.json(
        { error: "This product is no longer available for reorder." },
        { status: 409 }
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
      return NextResponse.json(
        { error: "Original material is no longer active." },
        { status: 409 }
      );
    }

    const finishingOptions = (product.finishing_options ?? []) as FinishingOption[];
    const finishingRates = (cfg.finishingCodes ?? []).map((code) => {
      const f = finishingOptions.find((opt) => opt.code === code);
      return f ? Number(f.ratePerUnit) : 0;
    });

    const settings = await getBusinessPricingSettings();
    const pricing = calculateOrderPricing({
      basePrice: Number(product.base_price),
      setupFee: Number(product.setup_fee),
      widthMm: Number(cfg.widthMm),
      heightMm: Number(cfg.heightMm),
      materialRatePerSqCm: Number(material.rate_per_sq_cm),
      quantity: Number(cfg.quantity),
      finishingRatesPerUnit: finishingRates,
      discountTiers: settings.discountTiers,
      taxRate: settings.tax.rate,
    });

    const orderNumber = `DH-${Date.now().toString().slice(-6)}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const { data: newOrder, error: orderErr } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_id: session.userId,
        division_id: product.division_id,
        status: "ORDER",
        payment_status: "pending",
        currency: settings.currency.code,
        subtotal: pricing.subtotalBeforeDiscount,
        discount_amount: pricing.discountAmount,
        tax_rate: pricing.taxRate,
        tax_amount: pricing.taxAmount,
        total_amount: pricing.totalPayable,
        billing_details: oldOrder.billing_details,
        shipping_details: oldOrder.shipping_details,
        pricing_snapshot: pricing,
        reordered_from_order_id: oldOrder.id,
      })
      .select()
      .single();

    if (orderErr || !newOrder) {
      return NextResponse.json({ error: "Failed to create reorder" }, { status: 500 });
    }

    const { data: newOrderItem } = await admin
      .from("order_items")
      .insert({
        order_id: newOrder.id,
        product_id: product.id,
        design_id: item.design_id,
        product_name: product.name,
        division_name: product.division?.name ?? item.division_name,
        quantity: cfg.quantity,
        unit_price: pricing.unitPriceInclusive,
        line_total: pricing.totalPayable,
        configuration_snapshot: item.configuration_snapshot,
        artwork_snapshot: item.artwork_snapshot,
      })
      .select()
      .single();

    const artworkHash = crypto
      .createHash("sha256")
      .update(JSON.stringify(item.artwork_snapshot ?? {}))
      .digest("hex");

    await admin.from("proofs").insert({
      order_id: newOrder.id,
      order_item_id: newOrderItem?.id ?? null,
      customer_id: session.userId,
      version_number: 1,
      status: "pending_review",
      artwork_hash: artworkHash,
      created_by: session.userId,
    });

    await admin.from("order_status_history").insert({
      order_id: newOrder.id,
      from_status: null,
      to_status: "ORDER",
      changed_by: session.userId,
      note: `Reordered from ${oldOrder.order_number} with recalculated pricing`,
    });

    const appUrl =
      process.env.APP_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      req.nextUrl.origin;

    const paymentSession = await createPaymentCheckoutSession({
      orderId: newOrder.id,
      orderNumber: newOrder.order_number,
      customerEmail: session.email,
      productName: product.name,
      totalAmount: pricing.totalPayable,
      currency: settings.currency.code,
      appUrl,
    });

    await admin.from("payments").insert({
      order_id: newOrder.id,
      customer_id: session.userId,
      provider: paymentSession.mode,
      provider_session_id: paymentSession.sessionId,
      idempotency_key: `reorder_${newOrder.id}`,
      amount: pricing.totalPayable,
      currency: settings.currency.code,
      status: paymentSession.mode === "dev_test" ? "paid" : "pending",
      is_test_mode: true,
      paid_at: paymentSession.mode === "dev_test" ? new Date().toISOString() : null,
    });

    if (paymentSession.mode === "dev_test") {
      await admin
        .from("orders")
        .update({ payment_status: "paid", status: "PROOF" })
        .eq("id", newOrder.id);
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: "customer",
      action: "order.reordered",
      entityType: "order",
      entityId: newOrder.id,
      metadata: { sourceOrder: oldOrder.order_number, total: pricing.totalPayable },
    });

    return NextResponse.json({
      orderId: newOrder.id,
      orderNumber: newOrder.order_number,
      checkoutUrl: paymentSession.checkoutUrl,
    });
  } catch (err) {
    console.error("[api/orders/reorder]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reorder failed" },
      { status: 500 }
    );
  }
}
