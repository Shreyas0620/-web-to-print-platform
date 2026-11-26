import { revalidatePath } from "next/cache";
import { requireCustomerSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Button, Card, Input, Badge } from "@/components/ui/primitives";

export default async function CustomerProfilePage() {
  const session = await requireCustomerSession();
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.userId)
    .single();

  async function updateProfile(formData: FormData) {
    "use server";
    const s = await requireCustomerSession();
    const sb = await createClient();
    const fullName = String(formData.get("fullName") || "").trim();
    const companyName = String(formData.get("companyName") || "").trim();
    const phone = String(formData.get("phone") || "").trim();

    await sb
      .from("profiles")
      .update({
        full_name: fullName,
        company_name: companyName || null,
        phone: phone || null,
      })
      .eq("id", s.userId);

    revalidatePath("/dashboard/profile");
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-[#101B19]">
          Profile & Account Settings
        </h1>
        <Badge tone="sage">Role: {session.isAdmin ? "Admin" : "Customer"}</Badge>
      </div>

      <Card className="p-6">
        <form action={updateProfile} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Email (Verified)
            </label>
            <Input value={session.email} disabled />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Full Name
            </label>
            <Input
              name="fullName"
              defaultValue={profile?.full_name || ""}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Company Name
            </label>
            <Input
              name="companyName"
              defaultValue={profile?.company_name || ""}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#747A75]">
              Phone
            </label>
            <Input name="phone" defaultValue={profile?.phone || ""} />
          </div>
          <Button type="submit">Save Profile</Button>
        </form>
      </Card>
    </div>
  );
}
