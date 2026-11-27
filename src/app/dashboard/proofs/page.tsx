import Link from "next/link";
import { requireCustomerSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/primitives";
import { ProofActionsPanel } from "@/components/dashboard/proof-actions";

export const dynamic = "force-dynamic";

export default async function CustomerProofsPage() {
  const session = await requireCustomerSession();
  const supabase = await createClient();

  const { data: proofs } = await supabase
    .from("proofs")
    .select("*, order:orders(order_number)")
    .eq("customer_id", session.userId)
    .neq("status", "superseded")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Proof Review & Approvals
      </h1>
      <div className="space-y-6">
        {(proofs ?? []).map((p) => (
          <div key={p.id} className="space-y-2">
            <div className="text-xs font-semibold text-[#747A75]">
              Order:{" "}
              <Link
                href={`/dashboard/orders/${p.order_id}`}
                className="text-[#17251F] underline"
              >
                {(p.order as { order_number?: string })?.order_number}
              </Link>
            </div>
            <ProofActionsPanel
              proof={p}
              orderNumber={(p.order as { order_number?: string })?.order_number}
            />
          </div>
        ))}
        {(proofs ?? []).length === 0 && (
          <Card className="p-10 text-center text-sm text-[#747A75]">
            No active proofs awaiting review.
          </Card>
        )}
      </div>
    </div>
  );
}
