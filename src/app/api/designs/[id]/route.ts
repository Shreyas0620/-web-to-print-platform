import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedSession } from "@/lib/auth/session";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("designs")
    .select("*, product:products(*)")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data || (data.customer_id !== session.userId && !session.isAdmin)) {
    return NextResponse.json({ error: "Design not found" }, { status: 404 });
  }

  return NextResponse.json({ design: data });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("designs")
    .select("id, customer_id")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!existing || (existing.customer_id !== session.userId && !session.isAdmin)) {
    return NextResponse.json({ error: "Design not found" }, { status: 404 });
  }

  const { error } = await supabase
    .from("designs")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: "Failed to delete design" }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
