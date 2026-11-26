import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, logAuditEvent } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { z } from "zod";

const settingsSchema = z.object({
  currency: z.object({
    code: z.string().min(3).max(6),
    symbol: z.string().min(1).max(4),
    locale: z.string().min(2).max(16),
  }),
  tax: z.object({
    label: z.string().min(1).max(32),
    rate: z.number().min(0).max(1),
    inclusive_display: z.boolean(),
  }),
});

export async function POST(req: NextRequest) {
  const session = await getAuthenticatedSession();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
  }

  const admin = createAdminClient();
  await admin.from("business_settings").upsert(
    [
      {
        setting_key: "currency_config",
        setting_value: parsed.data.currency,
        updated_by: session.userId,
      },
      {
        setting_key: "tax_config",
        setting_value: parsed.data.tax,
        updated_by: session.userId,
      },
    ],
    { onConflict: "setting_key" }
  );

  await logAuditEvent({
    actorId: session.userId,
    actorRole: "admin",
    action: "settings.updated",
    entityType: "business_settings",
  });

  return NextResponse.json({ updated: true });
}
