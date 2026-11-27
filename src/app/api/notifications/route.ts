import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(15);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load notifications" },
      { status: 500 }
    );
  }

  const list = data ?? [];
  const unreadCount = list.filter((n) => !n.is_read).length;

  return NextResponse.json({ notifications: list, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const notificationId =
    typeof body.notificationId === "string" ? body.notificationId : null;

  const supabase = await createClient();
  if (notificationId) {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId)
      .eq("user_id", session.userId);
  } else {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", session.userId)
      .eq("is_read", false);
  }

  return NextResponse.json({ updated: true });
}
