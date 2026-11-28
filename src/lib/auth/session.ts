import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AppRole } from "@/types/domain";

export interface AuthSession {
  userId: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  isAdmin: boolean;
  isFirstSession: boolean;
}

export async function getAuthenticatedSession(): Promise<AuthSession | null> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return null;
  }
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, email")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  const roles: AppRole[] =
    roleRows?.map((r) => r.role as AppRole) ?? ["customer"];

  return {
    userId: user.id,
    email: profile?.email || user.email || "",
    fullName: profile?.full_name || "",
    roles,
    isAdmin: roles.includes("admin"),
    isFirstSession: Boolean(user.user_metadata?.is_first_session),
  };
}

export async function requireCustomerSession(): Promise<AuthSession> {
  const session = await getAuthenticatedSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function requireAdminSession(): Promise<AuthSession> {
  const session = await getAuthenticatedSession();
  if (!session) {
    redirect("/login?redirect=/admin");
  }
  if (!session.isAdmin) {
    redirect("/dashboard");
  }
  return session;
}

export async function logAuditEvent(params: {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  try {
    const admin = createAdminClient();
    await admin.from("audit_logs").insert({
      actor_id: params.actorId ?? null,
      actor_role: params.actorRole ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      metadata: params.metadata ?? {},
      ip_address: params.ipAddress ?? null,
    });
  } catch (err) {
    console.error("[audit_log] failed:", err);
  }
}
