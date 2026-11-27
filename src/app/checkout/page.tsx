import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { CheckoutClient } from "@/components/checkout/checkout-client";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const session = await getAuthenticatedSession();
  if (!session) {
    redirect("/login?redirect=%2Fcheckout&reason=checkout_auth_required");
  }

  return (
    <CheckoutClient
      isAdmin={session.isAdmin}
      defaultEmail={session.email}
      defaultFullName={session.fullName}
    />
  );
}
