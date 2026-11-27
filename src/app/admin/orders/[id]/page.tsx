import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui/primitives";
import { PaymentStatusBadge } from "@/components/ui/payment-status-badge";
import { formatMoney } from "@/lib/pricing/engine";
import { AdminOrderControls } from "@/components/admin/order-controls";
import { Download } from "lucide-react";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession();
  const { id } = await params;
  const admin = createAdminClient();

  const { data: order } = await admin
    .from("orders")
    .select(
      `
      *,
      customer:profiles(full_name, email, phone),
      division:divisions(name),
      items:order_items(*),
      proofs(*, revision_requests:proof_revision_requests(*)),
      production_files(*)
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  const proofs = ((order.proofs ?? []) as Array<{
    id: string;
    version_number: number;
    status: string;
    admin_notes: string | null;
    created_at: string;
    revision_requests?: Array<{
      id: string;
      comment: string;
      resolved: boolean;
      created_at: string;
    }>;
  }>).sort((a, b) => b.version_number - a.version_number);

  const proofApproved = proofs.some((p) => p.status === "approved");
  const prodFiles = (order.production_files ?? []) as Array<{
    id: string;
    file_name: string;
    file_type: string;
    dpi: number;
    file_size_bytes: number;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-[#658B73] hover:underline"
          >
            ← Back to Orders
          </Link>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#101B19]">
            {order.order_number} — Production Control
          </h1>
        </div>
        <div className="flex gap-2">
          <Badge tone="dark">{order.status}</Badge>
          <PaymentStatusBadge status={order.payment_status} />
        </div>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 font-display text-base font-bold text-[#101B19]">
          Pipeline & Print Engine Actions
        </h2>
        <AdminOrderControls
          orderId={order.id}
          currentStatus={order.status}
          proofApproved={proofApproved}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#101B19]">
            Production Files (Admin Private Bucket)
          </h2>
          {prodFiles.length === 0 ? (
            <p className="text-xs text-[#747A75]">
              No production files generated yet. Approve proof and click
              &ldquo;Generate 300 DPI PDF &amp; PNG&rdquo; above.
            </p>
          ) : (
            <div className="space-y-2">
              {prodFiles.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded border border-[#E7E7E0] p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#101B19]">
                      {f.file_name}
                    </div>
                    <div className="text-[#747A75]">
                      {f.file_type.toUpperCase()} · {f.dpi} DPI ·{" "}
                      {Math.round(f.file_size_bytes / 1024)} KB
                    </div>
                  </div>
                  <a
                    href={`/api/admin/production-files/${f.id}/download`}
                    className="inline-flex items-center gap-1 rounded bg-[#17251F] px-3 py-1.5 font-semibold text-white"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-3 text-xs">
          <h2 className="font-display text-base font-bold text-[#101B19]">
            Proof History & Financial Summary
          </h2>
          {proofs.map((p) => (
            <div
              key={p.id}
              className="space-y-2 border-b border-[#E7E7E0]/60 pb-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">Proof v{p.version_number}</span>
                <Badge tone={p.status === "approved" ? "sage" : "copper"}>
                  {p.status}
                </Badge>
              </div>
              {p.revision_requests && p.revision_requests.length > 0 && (
                <div className="space-y-1.5 pl-2 border-l-2 border-[#C78952]">
                  {p.revision_requests.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded bg-[#C78952]/10 p-2 text-xs text-[#101B19]"
                    >
                      <span className="font-semibold text-[#7a4b21]">
                        Customer Revision Request:
                      </span>{" "}
                      {rev.comment}
                      <span className="block mt-0.5 text-[10px] text-[#747A75]">
                        {new Date(rev.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div className="pt-2 flex justify-between font-display text-base font-bold text-[#101B19]">
            <span>Order Total</span>
            <span>{formatMoney(Number(order.total_amount))}</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
