import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkoutSchema } from "@/lib/validation/schemas";
import { calculateOrderPricing, toMillimeters } from "@/lib/pricing/engine";
import { getBusinessPricingSettings } from "@/lib/catalog/queries";
import { createPaymentCheckoutSession } from "@/lib/payments/provider";
import { confirmOrderPayment } from "@/lib/payments/confirm";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sendTransactionalEmail } from "@/lib/email/resend";
import type { FinishingOption } from "@/types/domain";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`checkout:${session.userId}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many checkout attempts. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const admin = createAdminClient();

    const { data: product, error: prodErr } = await admin
      .from("products")
      .select("*, division:divisions(*), materials:product_materials(*)")
      .eq("id", input.productId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .maybeSingle();

    if (prodErr || !product) {
      return NextResponse.json({ error: "Product unavailable" }, { status: 404 });
    }

    const widthMm = toMillimeters(input.configuration.widthMm, input.configuration.unit);
    const heightMm = toMillimeters(input.configuration.heightMm, input.configuration.unit);

    const materials = (product.materials ?? []) as Array<{
      code: string;
      name: string;
      rate_per_sq_cm: number;
      is_active: boolean;
    }>;
    const material = materials.find(
      (m) => m.code === input.configuration.materialCode && m.is_active
    );
    if (!material) {
      return NextResponse.json({ error: "Selected material is invalid" }, { status: 400 });
    }

    const finishingOptions = (product.finishing_options ?? []) as FinishingOption[];
    const finishingRates = input.configuration.finishingCodes.map((code) => {
      const f = finishingOptions.find((opt) => opt.code === code);
      return f ? Number(f.ratePerUnit) : 0;
    });

    const settings = await getBusinessPricingSettings();
    const pricing = calculateOrderPricing({
      basePrice: Number(product.base_price),
      setupFee: Number(product.setup_fee),
      widthMm,
      heightMm,
      materialRatePerSqCm: Number(material.rate_per_sq_cm),
      quantity: input.configuration.quantity,
      finishingRatesPerUnit: finishingRates,
      discountTiers: settings.discountTiers,
      taxRate: settings.tax.rate,
    });

    let artworkSnapshot: Record<string, unknown> = {};
    let previewDataUrl: string | null = null;
    let uploadedProofExt: string | null = null;
    let uploadedSourcePath: string | null = null;
    if (input.designId) {
      const { data: design } = await admin
        .from("designs")
        .select("*")
        .eq("id", input.designId)
        .eq("customer_id", session.userId)
        .maybeSingle();
      if (design) {
        artworkSnapshot = {
          type: "designer",
          designId: design.id,
          version: design.current_version,
          canvasJson: design.canvas_json,
        };
        previewDataUrl = design.preview_data_url;
      }
    } else if (input.uploadedFileId) {
      const { data: uploaded } = await admin
        .from("uploaded_files")
        .select("*")
        .eq("id", input.uploadedFileId)
        .eq("customer_id", session.userId)
        .maybeSingle();
      if (uploaded) {
        artworkSnapshot = {
          type: "upload",
          uploadedFileId: uploaded.id,
          filename: uploaded.original_filename,
          storagePath: uploaded.storage_path,
          sha256: uploaded.sha256_hash,
        };
        if (
          uploaded.file_extension === "png" ||
          uploaded.file_extension === "pdf"
        ) {
          uploadedProofExt = uploaded.file_extension;
          uploadedSourcePath = uploaded.storage_path;
        }
      }
    }

    const orderNumber = `DH-${Date.now().toString().slice(-6)}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    let proofStoragePath: string | null = null;
    if (uploadedSourcePath && uploadedProofExt) {
      try {
        const { data: downloaded } = await admin.storage
          .from("customer-artwork")
          .download(uploadedSourcePath);
        if (downloaded) {
          const buf = Buffer.from(await downloaded.arrayBuffer());
          const destPath = `${session.userId}/${orderNumber}_v1.${uploadedProofExt}`;
          const { error: copyErr } = await admin.storage
            .from("proofs")
            .upload(destPath, buf, {
              contentType:
                uploadedProofExt === "pdf" ? "application/pdf" : "image/png",
              upsert: false,
            });
          if (!copyErr) {
            proofStoragePath = destPath;
          }
        }
      } catch (copyEx) {
        console.error("[api/checkout] proof copy warning:", copyEx);
      }
    }

    const { data: order, error: orderErr } = await admin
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
        billing_details: input.billingDetails,
        shipping_details: input.shippingDetails,
        pricing_snapshot: pricing,
        notes: input.notes ?? null,
      })
      .select()
      .single();

    if (orderErr || !order) {
      return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
    }

    const { data: orderItem } = await admin
      .from("order_items")
      .insert({
        order_id: order.id,
        product_id: product.id,
        design_id: input.designId ?? null,
        product_name: product.name,
        division_name: product.division?.name ?? "Print",
        quantity: input.configuration.quantity,
        unit_price: pricing.unitPriceInclusive,
        line_total: pricing.totalPayable,
        configuration_snapshot: {
          ...input.configuration,
          widthMm,
          heightMm,
          materialName: material.name,
        },
        artwork_snapshot: artworkSnapshot,
      })
      .select()
      .single();

    await admin.from("order_status_history").insert({
      order_id: order.id,
      from_status: null,
      to_status: "ORDER",
      changed_by: session.userId,
      note: "Order created at checkout",
    });

    // Create initial proof v1
    const artworkHash = crypto
      .createHash("sha256")
      .update(JSON.stringify(artworkSnapshot))
      .digest("hex");

    await admin.from("proofs").insert({
      order_id: order.id,
      order_item_id: orderItem?.id ?? null,
      customer_id: session.userId,
      version_number: 1,
      status: "pending_review",
      preview_storage_path: proofStoragePath,
      preview_data_url: previewDataUrl,
      artwork_hash: artworkHash,
      created_by: session.userId,
    });

    // Create Xero-ready invoice record
    const invoiceNumber = `INV-${orderNumber}`;
    await admin.from("invoices").insert({
      invoice_number: invoiceNumber,
      order_id: order.id,
      customer_id: session.userId,
      subtotal: pricing.subtotalBeforeDiscount,
      discount_amount: pricing.discountAmount,
      tax_amount: pricing.taxAmount,
      total_amount: pricing.totalPayable,
      currency: settings.currency.code,
      accounting_payload: {
        Type: "ACCREC",
        Contact: {
          Name: input.billingDetails.company || input.billingDetails.fullName,
          EmailAddress: input.billingDetails.email,
        },
        InvoiceNumber: invoiceNumber,
        Reference: orderNumber,
        CurrencyCode: settings.currency.code,
        LineItems: [
          {
            Description: `${product.name} (${widthMm}x${heightMm}mm, ${material.name})`,
            Quantity: input.configuration.quantity,
            UnitAmount: pricing.unitPriceExclusive,
            TaxAmount: pricing.taxAmount,
          },
        ],
      },
    });

    const appUrl =
      process.env.APP_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      req.nextUrl.origin;

    const paymentSession = await createPaymentCheckoutSession({
      orderId: order.id,
      orderNumber: order.order_number,
      customerEmail: input.billingDetails.email,
      productName: product.name,
      totalAmount: pricing.totalPayable,
      currency: settings.currency.code,
      appUrl,
      preferredMethod: input.paymentMethod,
    });

    const { error: payInsertErr } = await admin.from("payments").insert({
      order_id: order.id,
      customer_id: session.userId,
      provider: paymentSession.mode,
      provider_session_id: paymentSession.sessionId,
      idempotency_key: `checkout_${order.id}`,
      amount: pricing.totalPayable,
      currency: settings.currency.code,
      status: "pending",
      is_test_mode: true,
    });

    if (payInsertErr) {
      throw new Error(`Failed to record payment: ${payInsertErr.message}`);
    }

    if (paymentSession.mode === "dev_test") {
      await confirmOrderPayment({
        orderId: order.id,
        sessionId: paymentSession.sessionId,
        provider: "dev_test",
        actorId: session.userId,
        note: "Development test payment confirmed; proof v1 ready for review",
      });
      revalidatePath("/dashboard/orders");
      revalidatePath("/admin/orders");
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: session.isAdmin ? "admin" : "customer",
      action: "order.created",
      entityType: "order",
      entityId: order.id,
      metadata: { orderNumber, total: pricing.totalPayable, mode: paymentSession.mode },
    });

    // Non-blocking email notification
    await sendTransactionalEmail({
      to: input.billingDetails.email,
      type: "order_confirmation",
      customerName: input.billingDetails.fullName,
      orderNumber: order.order_number,
      details: `Your order for ${input.configuration.quantity} × ${product.name} has been received. Proof v1 is available in your dashboard.`,
      ctaUrl: `${appUrl}/dashboard/orders/${order.id}`,
    });

    return NextResponse.json({
      orderId: order.id,
      orderNumber: order.order_number,
      checkoutUrl: paymentSession.checkoutUrl,
      mode: paymentSession.mode,
    });
  } catch (err) {
    console.error("[api/checkout]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout failed" },
      { status: 500 }
    );
  }
}
