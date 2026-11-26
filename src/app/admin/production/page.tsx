import Link from "next/link";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui/primitives";
import { PIPELINE_SEQUENCE } from "@/lib/orders/pipeline";

export default async function AdminProductionPipelinePage() {
  await requireAdminSession();
  const admin = createAdminClient();

  const { data: orders } = await admin
    .from("orders")
    .select("id, order_number, status, total_amount, division:divisions(name)")
    .is("deleted_at", null)
    .neq("status", "CANCELLED")
    .order("created_at", { ascending: false });

  const list = orders ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#101B19]">
          Production Pipeline
        </h1>
        <p className="text-sm text-[#747A75]">
          QUOTE → ORDER → ARTWORK → PROOF → PRODUCTION → COMPLETED
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        {PIPELINE_SEQUENCE.map((stage) => {
          const stageOrders = list.filter((o) => o.status === stage);
          return (
            <Card key={stage} className="p-3 bg-white flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-[#E7E7E0] pb-2">
                <span className="font-display text-xs font-bold text-[#101B19]">
                  {stage}
                </span>
                <Badge tone="neutral">{stageOrders.length}</Badge>
              </div>
              <div className="space-y-2">
                {stageOrders.map((o) => (
                  <Link
                    key={o.id}
                    href={`/admin/orders/${o.id}`}
                    className="block rounded border border-[#E7E7E0] bg-[#F7F6F2] p-2.5 text-xs hover:border-[#17251F]"
                  >
                    <div className="font-mono font-bold text-[#101B19]">
                      {o.order_number}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#747A75]">
                      {(o.division as { name?: string })?.name}
                    </div>
                  </Link>
                ))}
                {stageOrders.length === 0 && (
                  <p className="py-4 text-center text-[11px] text-[#747A75]">
                    Empty
                  </p>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
