import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const session = await getAuthenticatedSession();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data: orders } = await admin
    .from("orders")
    .select("order_number, status, payment_status, currency, subtotal, discount_amount, tax_amount, total_amount, created_at")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  const header = "order_number,status,payment_status,currency,subtotal,discount_amount,tax_amount,total_amount,created_at";
  const rows = (orders ?? []).map((o) =>
    [
      o.order_number,
      o.status,
      o.payment_status,
      o.currency,
      o.subtotal,
      o.discount_amount,
      o.tax_amount,
      o.total_amount,
      o.created_at,
    ].join(",")
  );

  const csv = [header, ...rows].join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="digital-heroes-orders-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
