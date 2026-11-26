import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createProductSchema } from "@/lib/validation/schemas";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session || !session.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const admin = createAdminClient();
    const { data: product, error } = await admin
      .from("products")
      .insert({
        division_id: d.divisionId,
        name: d.name,
        slug: d.slug,
        description: d.description,
        images: d.imageUrl ? [d.imageUrl] : [],
        base_price: d.basePrice,
        setup_fee: d.setupFee,
        min_width_mm: d.minWidthMm,
        max_width_mm: d.maxWidthMm,
        min_height_mm: d.minHeightMm,
        max_height_mm: d.maxHeightMm,
        default_width_mm: d.defaultWidthMm,
        default_height_mm: d.defaultHeightMm,
        min_quantity: d.minQuantity,
        max_quantity: d.maxQuantity,
        bleed_mm: d.bleedMm,
        safe_margin_mm: d.safeMarginMm,
        print_dpi: d.printDpi,
        supports_variable_data: d.supportsVariableData,
        is_active: d.isActive,
      })
      .select()
      .single();

    if (error || !product) {
      return NextResponse.json(
        { error: error?.message || "Failed to create product" },
        { status: 400 }
      );
    }

    // Add default standard material so the product is immediately configurable
    await admin.from("product_materials").insert({
      product_id: product.id,
      name: "Standard Production Stock",
      code: "standard-stock",
      rate_per_sq_cm: 0.15,
      is_active: true,
    });

    await logAuditEvent({
      actorId: session.userId,
      actorRole: "admin",
      action: "product.created",
      entityType: "product",
      entityId: product.id,
      metadata: { name: product.name, slug: product.slug },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/products]", err);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
