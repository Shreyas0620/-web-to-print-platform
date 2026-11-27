import { requireCustomerSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/primitives";
import { PaymentStatusBadge } from "@/components/ui/payment-status-badge";
import { formatMoney } from "@/lib/pricing/engine";

export default async function CustomerInvoicesPage() {
  const session = await requireCustomerSession();
  const supabase = await createClient();

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, order:orders(order_number, payment_status)")
    .eq("customer_id", session.userId)
    .order("issued_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Invoices & Receipts
      </h1>
      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E7E0] text-xs uppercase text-[#747A75]">
                <th className="py-2">Invoice #</th>
                <th className="py-2">Order #</th>
                <th className="py-2">Issued</th>
                <th className="py-2">Tax</th>
                <th className="py-2">Total</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {(invoices ?? []).map((inv) => (
                <tr key={inv.id} className="border-b border-[#E7E7E0]/60">
                  <td className="py-3 font-mono text-xs font-semibold">
                    {inv.invoice_number}
                  </td>
                  <td className="py-3 font-mono text-xs">
                    {(inv.order as { order_number?: string })?.order_number}
                  </td>
                  <td className="py-3 text-xs text-[#747A75]">
                    {new Date(inv.issued_at).toLocaleDateString()}
                  </td>
                  <td className="py-3">{formatMoney(Number(inv.tax_amount))}</td>
                  <td className="py-3 font-semibold">
                    {formatMoney(Number(inv.total_amount))}
                  </td>
                  <td className="py-3">
                    <PaymentStatusBadge
                      status={
                        (inv.order as { payment_status?: string })
                          ?.payment_status ?? "pending"
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(invoices ?? []).length === 0 && (
            <p className="py-8 text-center text-sm text-[#747A75]">
              No invoices issued yet.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
