import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { z } from "zod";

const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(140),
  description: z.string().trim().min(10).max(2000),
  basePrice: z.number().finite().nonnegative(),
  setupFee: z.number().finite().nonnegative(),
  minWidthMm: z.number().finite().positive(),
  maxWidthMm: z.number().finite().positive(),
  minHeightMm: z.number().finite().positive(),
  maxHeightMm: z.number().finite().positive(),
  minQuantity: z.number().int().min(1),
  maxQuantity: z.number().int().min(1),
  bleedMm: z.number().finite().min(0).max(25),
  safeMarginMm: z.number().finite().min(0).max(50),
  printDpi: z.number().int().min(72).max(1200),
  supportsVariableData: z.boolean(),
  isActive: z.boolean(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getAuthenticatedSession();
    if (!session || !session.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const admin = createAdminClient();
    const { data: updated, error } = await admin
      .from("products")
      .update({
        name: d.name,
        description: d.description,
        base_price: d.basePrice,
        setup_fee: d.setupFee,
        min_width_mm: d.minWidthMm,
        max_width_mm: d.maxWidthMm,
        min_height_mm: d.minHeightMm,
        max_height_mm: d.maxHeightMm,
        min_quantity: d.minQuantity,
        max_quantity: d.maxQuantity,
        bleed_mm: d.bleedMm,
        safe_margin_mm: d.safeMarginMm,
        print_dpi: d.printDpi,
        supports_variable_data: d.supportsVariableData,
        is_active: d.isActive,
      })
      .eq("id", id)
      .is("deleted_at", null)
      .select()
      .maybeSingle();

    if (error || !updated) {
      return NextResponse.json(
        { error: error?.message || "Product not found" },
        { status: 400 }
      );
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: "admin",
      action: "product.updated",
      entityType: "product",
      entityId: updated.id,
      metadata: { name: updated.name, isActive: updated.is_active },
    });

    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error("[api/admin/products/[id] PATCH]", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
