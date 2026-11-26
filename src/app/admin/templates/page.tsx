import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui/primitives";

export default async function AdminTemplatesPage() {
  await requireAdminSession();
  const admin = createAdminClient();

  const { data: templates } = await admin
    .from("product_templates")
    .select("*, product:products(name)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Designer Templates
      </h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(templates ?? []).map((t) => (
          <Card key={t.id} className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <Badge tone="sage">
                {(t.product as { name?: string })?.name}
              </Badge>
              <span className="text-xs text-[#747A75]">
                {t.width_mm} × {t.height_mm} mm
              </span>
            </div>
            <h2 className="font-display text-base font-bold text-[#101B19]">
              {t.name}
            </h2>
            <p className="text-xs text-[#747A75]">{t.description}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
