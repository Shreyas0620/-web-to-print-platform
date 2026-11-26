import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Admin-only authenticated endpoint to generate short-lived (60s) signed URLs
 * for private production files. Customers are strictly denied (403).
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;
  const session = await getAuthenticatedSession();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data: file } = await admin
    .from("production_files")
    .select("*")
    .eq("id", fileId)
    .maybeSingle();

  if (!file) {
    return NextResponse.json({ error: "Production file not found" }, { status: 404 });
  }

  const { data: signed, error } = await admin.storage
    .from(file.storage_bucket)
    .createSignedUrl(file.storage_path, 60, {
      download: file.file_name,
    });

  if (error || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Could not generate signed download link" },
      { status: 500 }
    );
  }

  await logAuditEvent({
    actorId: session.userId,
    actorRole: "admin",
    action: "production.file_downloaded",
    entityType: "production_file",
    entityId: file.id,
    metadata: { fileName: file.file_name, orderId: file.order_id },
  });

  return NextResponse.redirect(signed.signedUrl);
}
