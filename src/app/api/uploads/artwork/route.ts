import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  MAX_ARTWORK_FILE_BYTES,
  computeSha256,
  generateSafeStorageFilename,
  isAllowedMimeAndExt,
  sanitizeSvgContent,
  validateMagicBytes,
} from "@/lib/security/file-validation";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`upload:${session.userId}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many uploads. Please wait a minute." },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const designId = formData.get("designId");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_ARTWORK_FILE_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 25 MB." },
        { status: 400 }
      );
    }

    const mimeCheck = isAllowedMimeAndExt(file.name, file.type);
    if (!mimeCheck.valid || !mimeCheck.ext) {
      return NextResponse.json(
        { error: "Unsupported file format. Allowed: PDF, SVG, AI, PNG." },
        { status: 400 }
      );
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    if (!validateMagicBytes(rawBuffer, mimeCheck.ext)) {
      return NextResponse.json(
        { error: "File signature does not match declared file type." },
        { status: 400 }
      );
    }

    let finalBuffer = rawBuffer;
    let isSanitized = false;

    if (mimeCheck.ext === "svg") {
      const sanitized = sanitizeSvgContent(rawBuffer.toString("utf8"));
      finalBuffer = Buffer.from(sanitized, "utf8");
      isSanitized = true;
    }

    const safeFilename = generateSafeStorageFilename(mimeCheck.ext);
    const storagePath = `${session.userId}/${safeFilename}`;
    const sha256Hash = computeSha256(finalBuffer);

    const admin = createAdminClient();
    const { error: uploadErr } = await admin.storage
      .from("customer-artwork")
      .upload(storagePath, finalBuffer, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadErr) {
      console.error("[uploads/artwork] storage error:", uploadErr);
      return NextResponse.json(
        { error: "Failed to store uploaded artwork" },
        { status: 500 }
      );
    }

    const { data: record, error: dbErr } = await admin
      .from("uploaded_files")
      .insert({
        customer_id: session.userId,
        design_id: typeof designId === "string" && designId ? designId : null,
        original_filename: file.name.slice(0, 180),
        safe_filename: safeFilename,
        file_extension: mimeCheck.ext,
        mime_type: file.type || "application/octet-stream",
        file_size_bytes: finalBuffer.length,
        sha256_hash: sha256Hash,
        storage_bucket: "customer-artwork",
        storage_path: storagePath,
        is_sanitized: isSanitized,
      })
      .select()
      .single();

    if (dbErr) {
      return NextResponse.json(
        { error: "Failed to record uploaded file" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        file: record,
        previewSvg: mimeCheck.ext === "svg" ? finalBuffer.toString("utf8") : undefined,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[api/uploads/artwork]", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
