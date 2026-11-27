import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  MAX_CSV_BYTES,
  parseAndValidateCsv,
} from "@/lib/print/csv-merge";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const productId = formData.get("productId");
    const designId = formData.get("designId");
    const mappingRaw = formData.get("columnMapping");
    const requiredRaw = formData.get("requiredFields");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "CSV file is required" }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_CSV_BYTES) {
      return NextResponse.json(
        { error: "CSV file must be under 2 MB." },
        { status: 400 }
      );
    }

    if (typeof productId !== "string" || !productId) {
      return NextResponse.json({ error: "productId is required" }, { status: 400 });
    }

    const csvText = await file.text();
    const requiredFields: string[] = requiredRaw
      ? JSON.parse(String(requiredRaw))
      : [];
    const columnMapping: Record<string, string> = mappingRaw
      ? JSON.parse(String(mappingRaw))
      : {};

    const parsed = parseAndValidateCsv(csvText, requiredFields);

    const admin = createAdminClient();
    const { data: job, error: jobErr } = await admin
      .from("variable_data_jobs")
      .insert({
        customer_id: session.userId,
        product_id: productId,
        design_id: typeof designId === "string" && designId ? designId : null,
        source_filename: file.name.slice(0, 180),
        column_mapping: columnMapping,
        total_rows: parsed.rows.length + parsed.invalidRows.length,
        valid_rows: parsed.rows.length,
        status: "pending",
        error_summary: parsed.invalidRows,
      })
      .select()
      .single();

    if (jobErr || !job) {
      return NextResponse.json(
        { error: "Failed to create variable-data job" },
        { status: 500 }
      );
    }

    const rowInserts = [
      ...parsed.rows.map((row, idx) => ({
        job_id: job.id,
        row_index: idx + 1,
        row_data: row,
        is_valid: true,
      })),
      ...parsed.invalidRows.map((inv) => ({
        job_id: job.id,
        row_index: inv.rowIndex,
        row_data: {},
        is_valid: false,
        validation_error: inv.reason,
      })),
    ];

    if (rowInserts.length > 0) {
      await admin.from("variable_data_rows").insert(rowInserts);
    }

    return NextResponse.json(
      {
        job,
        headers: parsed.headers,
        previewRows: parsed.rows.slice(0, 10),
        validCount: parsed.rows.length,
        invalidRows: parsed.invalidRows,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[api/csv-merge]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "CSV processing failed" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const jobId = typeof body.jobId === "string" ? body.jobId : "";
    const columnMapping =
      body.columnMapping && typeof body.columnMapping === "object"
        ? body.columnMapping
        : null;

    if (!jobId || !columnMapping) {
      return NextResponse.json(
        { error: "jobId and columnMapping are required" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: updated, error } = await admin
      .from("variable_data_jobs")
      .update({ column_mapping: columnMapping })
      .eq("id", jobId)
      .eq("customer_id", session.userId)
      .select("id, column_mapping")
      .maybeSingle();

    if (error || !updated) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    return NextResponse.json({ job: updated });
  } catch (err) {
    console.error("[api/csv-merge PATCH]", err);
    return NextResponse.json(
      { error: "Failed to save column mapping" },
      { status: 500 }
    );
  }
}
