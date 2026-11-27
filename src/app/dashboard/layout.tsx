import { requireCustomerSession } from "@/lib/auth/session";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireCustomerSession();

  return (
    <DashboardShell
      mode="customer"
      userEmail={session.email}
      isAdmin={session.isAdmin}
    >
      {children}
    </DashboardShell>
  );
}
