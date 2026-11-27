import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; proofId: string }> }
) {
  try {
    const { id: orderId, proofId } = await params;
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: proof, error } = await admin
      .from("proofs")
      .select("id, order_id, customer_id, preview_storage_path, preview_data_url")
      .eq("id", proofId)
      .eq("order_id", orderId)
      .maybeSingle();

    if (
      error ||
      !proof ||
      (proof.customer_id !== session.userId && !session.isAdmin)
    ) {
      return NextResponse.json({ error: "Proof not found" }, { status: 404 });
    }

    if (proof.preview_storage_path) {
      const { data: signed, error: signErr } = await admin.storage
        .from("proofs")
        .createSignedUrl(proof.preview_storage_path, 120);

      if (signErr || !signed?.signedUrl) {
        return NextResponse.json(
          { error: "Failed to generate proof preview URL" },
          { status: 500 }
        );
      }

      const isPdf = proof.preview_storage_path.toLowerCase().endsWith(".pdf");
      return NextResponse.json({
        available: true,
        url: signed.signedUrl,
        fileType: isPdf ? "pdf" : "image",
      });
    }

    if (proof.preview_data_url) {
      const isPdf = proof.preview_data_url.startsWith("data:application/pdf");
      return NextResponse.json({
        available: true,
        url: proof.preview_data_url,
        fileType: isPdf ? "pdf" : "image",
      });
    }

    return NextResponse.json({ available: false, url: null, fileType: null });
  } catch (err) {
    console.error("[api/orders/proofs/preview]", err);
    return NextResponse.json(
      { error: "Unable to load proof preview" },
      { status: 500 }
    );
  }
}
