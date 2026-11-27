import { requireAdminSession } from "@/lib/auth/session";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdminSession();

  return (
    <DashboardShell
      mode="admin"
      userEmail={session.email}
      isAdmin={session.isAdmin}
    >
      {children}
    </DashboardShell>
  );
}
