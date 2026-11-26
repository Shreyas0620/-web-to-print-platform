import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedSession } from "@/lib/auth/session";
import {
  saveDesignSchema,
  validateCanvasGeometry,
} from "@/lib/validation/schemas";

export async function GET() {
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("designs")
    .select("*, product:products(id, name, slug)")
    .eq("customer_id", session.userId)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Failed to load designs" }, { status: 500 });
  }

  return NextResponse.json({ designs: data ?? [] });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = saveDesignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid design payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const canvasW = input.canvasJson.widthPx || 600;
    const canvasH =
      input.canvasJson.heightPx ||
      Math.round(canvasW * (input.heightMm / input.widthMm));

    const geometryCheck = validateCanvasGeometry(
      input.canvasJson.objects,
      canvasW,
      canvasH,
      16
    );
    if (!geometryCheck.valid) {
      return NextResponse.json(
        { error: "Print-area constraint violation", details: geometryCheck.errors },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const artworkHash = crypto
      .createHash("sha256")
      .update(JSON.stringify(input.canvasJson))
      .digest("hex");

    if (input.designId) {
      const { data: existing } = await supabase
        .from("designs")
        .select("id, customer_id, current_version")
        .eq("id", input.designId)
        .is("deleted_at", null)
        .maybeSingle();

      if (!existing || existing.customer_id !== session.userId) {
        return NextResponse.json({ error: "Design not found" }, { status: 404 });
      }

      const nextVersion = existing.current_version + 1;
      const { data: updated, error: updateErr } = await supabase
        .from("designs")
        .update({
          title: input.title,
          width_mm: input.widthMm,
          height_mm: input.heightMm,
          configuration: input.configuration,
          canvas_json: input.canvasJson,
          preview_data_url: input.previewDataUrl ?? null,
          current_version: nextVersion,
          is_approved: false, // Invalidate prior approval on edit
        })
        .eq("id", existing.id)
        .select()
        .single();

      if (updateErr) {
        return NextResponse.json({ error: "Failed to update design" }, { status: 500 });
      }

      await supabase.from("design_versions").insert({
        design_id: existing.id,
        version_number: nextVersion,
        canvas_json: input.canvasJson,
        configuration: input.configuration,
        artwork_hash: artworkHash,
        created_by: session.userId,
      });

      return NextResponse.json({ design: updated });
    }

    const { data: created, error: createErr } = await supabase
      .from("designs")
      .insert({
        customer_id: session.userId,
        product_id: input.productId,
        template_id: input.templateId ?? null,
        title: input.title,
        width_mm: input.widthMm,
        height_mm: input.heightMm,
        configuration: input.configuration,
        canvas_json: input.canvasJson,
        preview_data_url: input.previewDataUrl ?? null,
        current_version: 1,
      })
      .select()
      .single();

    if (createErr || !created) {
      return NextResponse.json({ error: "Failed to save design" }, { status: 500 });
    }

    await supabase.from("design_versions").insert({
      design_id: created.id,
      version_number: 1,
      canvas_json: input.canvasJson,
      configuration: input.configuration,
      artwork_hash: artworkHash,
      created_by: session.userId,
    });

    return NextResponse.json({ design: created }, { status: 201 });
  } catch (err) {
    console.error("[api/designs POST]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
