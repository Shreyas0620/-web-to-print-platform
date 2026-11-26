"use client";

import React, { useState } from "react";
import { FileUp, Table2, CheckCircle2 } from "lucide-react";
import { Button, Card, Badge } from "@/components/ui/primitives";
import { useCart } from "@/components/providers/cart-provider";

export function ArtworkUploader({
  productId,
  supportsVariableData,
}: {
  productId: string;
  supportsVariableData: boolean;
}) {
  const { item, setItem } = useCart();
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    id: string;
    original_filename: string;
    file_extension: string;
  } | null>(null);
  const [uploadError, setUploadError] = useState("");

  // CSV Variable Data state
  const [csvUploading, setCsvUploading] = useState(false);
  const [csvResult, setCsvResult] = useState<{
    jobId: string;
    headers: string[];
    previewRows: Record<string, string>[];
    validCount: number;
    invalidCount: number;
  } | null>(null);
  const [csvError, setCsvError] = useState("");

  const handleArtworkFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError("");

    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/uploads/artwork", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Upload failed.");
        return;
      }
      setUploadResult(data.file);
      if (item) {
        setItem({
          ...item,
          uploadedFileId: data.file.id,
          artworkTitle: data.file.original_filename,
        });
      }
    } catch {
      setUploadError("Upload error. Please ensure you are signed in.");
    } finally {
      setUploading(false);
    }
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvUploading(true);
    setCsvError("");

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("productId", productId);
      const res = await fetch("/api/csv-merge", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setCsvError(data.error || "CSV validation failed.");
        return;
      }
      setCsvResult({
        jobId: data.job.id,
        headers: data.headers,
        previewRows: data.previewRows,
        validCount: data.validCount,
        invalidCount: data.invalidRows?.length ?? 0,
      });
      if (item) {
        setItem({
          ...item,
          variableDataJobId: data.job.id,
        });
      }
    } catch {
      setCsvError("Failed to upload CSV.");
    } finally {
      setCsvUploading(false);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#101B19]">
            Upload Finished Artwork
          </h3>
          <Badge tone="neutral">PDF · SVG · AI · PNG</Badge>
        </div>
        <p className="text-xs text-[#747A75]">
          Files are validated by magic-byte signature, sanitized (for SVG), and
          stored in private customer storage. Max 25 MB.
        </p>
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-[#E7E7E0] bg-[#F7F6F2] px-4 text-xs font-semibold text-[#17251F] hover:border-[#17251F]">
          <FileUp className="h-4 w-4 text-[#658B73]" />
          {uploading ? "Validating & Uploading..." : "Select Artwork File"}
          <input
            type="file"
            accept=".pdf,.svg,.ai,.png"
            className="hidden"
            onChange={handleArtworkFile}
          />
        </label>
        {uploadError && <p className="text-xs text-red-700">{uploadError}</p>}
        {uploadResult && (
          <div className="flex items-center gap-2 rounded border border-[#658B73]/40 bg-[#658B73]/10 p-2.5 text-xs text-[#17251F]">
            <CheckCircle2 className="h-4 w-4 text-[#658B73]" />
            Uploaded <strong>{uploadResult.original_filename}</strong> (
            {uploadResult.file_extension.toUpperCase()})
          </div>
        )}
      </Card>

      {supportsVariableData && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#101B19]">
              CSV Variable-Data Merge
            </h3>
            <Badge tone="copper">Bulk Merge</Badge>
          </div>
          <p className="text-xs text-[#747A75]">
            Upload a CSV (e.g. <code>bib_number,name,category</code>) to
            auto-generate one print file per row with shrink-to-fit text.
          </p>
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-[#E7E7E0] bg-[#F7F6F2] px-4 text-xs font-semibold text-[#17251F] hover:border-[#17251F]">
            <Table2 className="h-4 w-4 text-[#C78952]" />
            {csvUploading ? "Parsing CSV..." : "Upload Variable Data CSV"}
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCsvFile}
            />
          </label>
          {csvError && <p className="text-xs text-red-700">{csvError}</p>}
          {csvResult && (
            <div className="space-y-2 text-xs">
              <div className="rounded border border-[#658B73]/40 bg-[#658B73]/10 p-2.5 text-[#17251F]">
                Parsed <strong>{csvResult.validCount}</strong> valid rows (
                {csvResult.invalidCount} invalid).
              </div>
              <div className="max-h-28 overflow-auto rounded border border-[#E7E7E0]">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-[#F7F6F2]">
                    <tr>
                      {csvResult.headers.map((h) => (
                        <th key={h} className="px-2 py-1">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvResult.previewRows.slice(0, 4).map((r, i) => (
                      <tr key={i} className="border-t border-[#E7E7E0]">
                        {csvResult.headers.map((h) => (
                          <td key={h} className="px-2 py-1">
                            {r[h]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
