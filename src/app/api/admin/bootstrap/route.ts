import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/auth/session";
import { z } from "zod";

const bootstrapSchema = z.object({
  email: z.string().email(),
  secret: z.string().min(16),
});

/**
 * Trusted server-side mechanism to promote an existing registered user to 'admin'.
 * Protected by constant-time comparison against ADMIN_BOOTSTRAP_SECRET.
 */
export async function POST(req: NextRequest) {
  try {
    const expectedSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
    if (!expectedSecret || expectedSecret.includes("replace-with")) {
      return NextResponse.json(
        { error: "ADMIN_BOOTSTRAP_SECRET is not configured on the server." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = bootstrapSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const a = Buffer.from(parsed.data.secret);
    const b = Buffer.from(expectedSecret);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("id, email")
      .eq("email", parsed.data.email)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json(
        { error: "User must register an account before admin promotion." },
        { status: 404 }
      );
    }

    await admin
      .from("user_roles")
      .upsert(
        { user_id: profile.id, role: "admin" },
        { onConflict: "user_id,role" }
      );

    await logAuditEvent({
      actorId: profile.id,
      actorRole: "system",
      action: "admin.bootstrapped",
      entityType: "user",
      entityId: profile.id,
      metadata: { email: profile.email },
    });

    return NextResponse.json({
      promoted: true,
      userId: profile.id,
      email: profile.email,
    });
  } catch (err) {
    console.error("[api/admin/bootstrap]", err);
    return NextResponse.json({ error: "Bootstrap failed" }, { status: 500 });
  }
}
