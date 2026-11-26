import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateProductionPrintFiles } from "@/lib/print/pdf-engine";
import { generateVariableDataZip } from "@/lib/print/csv-merge";
import type { CanvasDocument } from "@/types/domain";

/**
 * Generates high-resolution PDF & PNG production files on the server.
 * Strictly enforces that the active proof is 'approved' before generating or unlocking files.
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: orderId } = await params;
    const session = await getAuthenticatedSession();
    if (!session || !session.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const admin = createAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select(
        `
        *,
        items:order_items(*, product:products(*)),
        proofs(*)
      `
      )
      .eq("id", orderId)
      .maybeSingle();

    if (!order || !order.items || order.items.length === 0) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const proofs = (order.proofs ?? []) as Array<{
      id: string;
      status: string;
      version_number: number;
    }>;
    const approvedProof = proofs
      .sort((a, b) => b.version_number - a.version_number)
      .find((p) => p.status === "approved");

    if (!approvedProof) {
      return NextResponse.json(
        {
          error:
            "Production files are locked until the customer approves the active proof.",
        },
        { status: 409 }
      );
    }

    const item = order.items[0];
    const product = item.product;
    const cfg = (item.configuration_snapshot ?? {}) as {
      widthMm?: number;
      heightMm?: number;
    };
    const artwork = (item.artwork_snapshot ?? {}) as {
      canvasJson?: CanvasDocument;
    };

    const canvasDocument: CanvasDocument = artwork.canvasJson ?? {
      background: "#FFFFFF",
      widthPx: 600,
      heightPx: 400,
      objects: [
        {
          type: "textbox",
          left: 40,
          top: 140,
          width: 520,
          text: `${order.order_number}\n${item.product_name}`,
          fontSize: 32,
          fontWeight: "bold",
          fill: "#17251F",
          textAlign: "center",
        },
      ],
    };

    const widthMm = Number(cfg.widthMm || product?.default_width_mm || 100);
    const heightMm = Number(cfg.heightMm || product?.default_height_mm || 100);
    const bleedMm = Number(product?.bleed_mm ?? 3);
    const safeMarginMm = Number(product?.safe_margin_mm ?? 5);
    const dpi = Number(product?.print_dpi ?? 300);

    const { data: job } = await admin
      .from("production_jobs")
      .upsert(
        {
          order_id: orderId,
          approved_proof_id: approvedProof.id,
          status: "processing",
          assigned_to: session.userId,
          dpi,
          bleed_mm: bleedMm,
          started_at: new Date().toISOString(),
        },
        { onConflict: "order_id" }
      )
      .select()
      .single();

    const rendered = await generateProductionPrintFiles({
      orderNumber: order.order_number,
      productType: item.division_name || "Print",
      widthMm,
      heightMm,
      bleedMm,
      safeMarginMm,
      dpi,
      canvasDocument,
    });

    const pdfPath = `${order.order_number}/${rendered.pdfFilename}`;
    const pngPath = `${order.order_number}/${rendered.pngFilename}`;

    await admin.storage
      .from("production-files")
      .upload(pdfPath, rendered.pdfBuffer, {
        contentType: "application/pdf",
        upsert: true,
      });

    await admin.storage
      .from("production-files")
      .upload(pngPath, rendered.pngBuffer, {
        contentType: "image/png",
        upsert: true,
      });

    const createdFiles = [];
    if (job) {
      const { data: pdfRow } = await admin
        .from("production_files")
        .insert({
          production_job_id: job.id,
          order_id: orderId,
          proof_id: approvedProof.id,
          file_type: "pdf",
          file_name: rendered.pdfFilename,
          storage_bucket: "production-files",
          storage_path: pdfPath,
          file_size_bytes: rendered.pdfBuffer.length,
          dpi,
          created_by: session.userId,
        })
        .select()
        .single();
      if (pdfRow) createdFiles.push(pdfRow);

      const { data: pngRow } = await admin
        .from("production_files")
        .insert({
          production_job_id: job.id,
          order_id: orderId,
          proof_id: approvedProof.id,
          file_type: "png",
          file_name: rendered.pngFilename,
          storage_bucket: "production-files",
          storage_path: pngPath,
          file_size_bytes: rendered.pngBuffer.length,
          dpi,
          created_by: session.userId,
        })
        .select()
        .single();
      if (pngRow) createdFiles.push(pngRow);

      // If variable-data CSV job is linked to this order, generate consolidated ZIP
      const { data: csvJob } = await admin
        .from("variable_data_jobs")
        .select("*, rows:variable_data_rows(*)")
        .eq("order_id", orderId)
        .maybeSingle();

      if (csvJob && csvJob.rows && csvJob.rows.length > 0 && job) {
        const validRows = (csvJob.rows as Array<{ is_valid: boolean; row_data: Record<string, string> }>)
          .filter((r) => r.is_valid)
          .map((r) => r.row_data);

        if (validRows.length > 0) {
          const zipBuffer = await generateVariableDataZip({
            orderNumber: order.order_number,
            productType: item.division_name || "Bibs",
            widthMm,
            heightMm,
            bleedMm,
            safeMarginMm,
            dpi,
            template: canvasDocument,
            rows: validRows,
            columnMapping: (csvJob.column_mapping ?? {}) as Record<string, string>,
          });

          const zipFilename = `${order.order_number}_VariableData_${new Date().toISOString().slice(0, 10)}_Batch.zip`;
          const zipPath = `${order.order_number}/${zipFilename}`;
          await admin.storage
            .from("production-files")
            .upload(zipPath, zipBuffer, {
              contentType: "application/zip",
              upsert: true,
            });

          const { data: zipRow } = await admin
            .from("production_files")
            .insert({
              production_job_id: job.id,
              order_id: orderId,
              proof_id: approvedProof.id,
              file_type: "zip",
              file_name: zipFilename,
              storage_bucket: "production-files",
              storage_path: zipPath,
              file_size_bytes: zipBuffer.length,
              dpi,
              created_by: session.userId,
            })
            .select()
            .single();
          if (zipRow) createdFiles.push(zipRow);
        }
      }

      await admin
        .from("production_jobs")
        .update({ status: "ready", completed_at: new Date().toISOString() })
        .eq("id", job.id);
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: "admin",
      action: "production.files_generated",
      entityType: "order",
      entityId: orderId,
      metadata: { fileCount: createdFiles.length, dpi },
    });

    return NextResponse.json({ files: createdFiles }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/orders/generate-production]", err);
    return NextResponse.json(
      { error: "Production file generation failed" },
      { status: 500 }
    );
  }
}
