import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui/primitives";
import { Download } from "lucide-react";

export default async function AdminProductionFilesPage() {
  await requireAdminSession();
  const admin = createAdminClient();

  const { data: files } = await admin
    .from("production_files")
    .select("*, order:orders(order_number)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#101B19]">
        Production Files Registry
      </h1>
      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E7E0] text-xs uppercase text-[#747A75]">
                <th className="py-2">File Name</th>
                <th className="py-2">Order #</th>
                <th className="py-2">Format</th>
                <th className="py-2">DPI</th>
                <th className="py-2">Size</th>
                <th className="py-2 text-right">Download</th>
              </tr>
            </thead>
            <tbody>
              {(files ?? []).map((f) => (
                <tr key={f.id} className="border-b border-[#E7E7E0]/60">
                  <td className="py-3 font-mono text-xs font-semibold">
                    {f.file_name}
                  </td>
                  <td className="py-3 font-mono text-xs">
                    {(f.order as { order_number?: string })?.order_number}
                  </td>
                  <td className="py-3">
                    <Badge tone="sage">{f.file_type.toUpperCase()}</Badge>
                  </td>
                  <td className="py-3 text-xs">{f.dpi} DPI</td>
                  <td className="py-3 text-xs text-[#747A75]">
                    {Math.round(Number(f.file_size_bytes) / 1024)} KB
                  </td>
                  <td className="py-3 text-right">
                    <a
                      href={`/api/admin/production-files/${f.id}/download`}
                      className="inline-flex items-center gap-1 rounded bg-[#17251F] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <Download className="h-3.5 w-3.5" /> Signed URL
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(files ?? []).length === 0 && (
            <p className="py-8 text-center text-sm text-[#747A75]">
              No production files generated yet.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
