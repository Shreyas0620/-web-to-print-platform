import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { AdminProfileView } from "@/components/admin/admin-profile-view";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage() {
  const session = await requireAdminSession();
  const admin = createAdminClient();

  const { data: profile } = await admin
    .from("profiles")
    .select("full_name, email, company_name, phone, is_active, created_at")
    .eq("id", session.userId)
    .maybeSingle();

  return (
    <AdminProfileView
      fullName={profile?.full_name || session.fullName}
      email={profile?.email || session.email}
      roles={session.roles}
      isActive={profile?.is_active ?? true}
      createdAt={profile?.created_at ?? null}
      companyName={profile?.company_name ?? null}
      phone={profile?.phone ?? null}
    />
  );
}
