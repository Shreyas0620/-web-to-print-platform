"use client";

import React, { useState } from "react";
import { FileUp, Table2, CheckCircle2 } from "lucide-react";
import { Button, Card, Badge, Select } from "@/components/ui/primitives";
import { useCart } from "@/components/providers/cart-provider";

const TEMPLATE_PLACEHOLDERS = [
  { key: "bib_number", label: "Bib / Plate Number ({{bib_number}})" },
  { key: "name", label: "Participant Name ({{name}})" },
  { key: "category", label: "Race Category ({{category}})" },
];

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
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [mappingSaved, setMappingSaved] = useState(false);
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
    setMappingSaved(false);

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

      const headers: string[] = data.headers ?? [];
      const autoMap: Record<string, string> = {};
      for (const ph of TEMPLATE_PLACEHOLDERS) {
        const match = headers.find(
          (h) => h.toLowerCase() === ph.key.toLowerCase()
        );
        if (match) autoMap[ph.key] = match;
      }
      setColumnMapping(autoMap);

      setCsvResult({
        jobId: data.job.id,
        headers,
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

  const handleSaveMapping = async () => {
    if (!csvResult) return;
    setMappingSaved(false);
    const res = await fetch("/api/csv-merge", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId: csvResult.jobId,
        columnMapping,
      }),
    });
    if (res.ok) {
      setMappingSaved(true);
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
            Upload a CSV and map its columns to artwork placeholders to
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
            <div className="space-y-3 text-xs">
              <div className="rounded border border-[#658B73]/40 bg-[#658B73]/10 p-2.5 text-[#17251F]">
                Parsed <strong>{csvResult.validCount}</strong> valid rows (
                {csvResult.invalidCount} invalid).
              </div>

              {/* Manual Column Mapping Dropdowns */}
              <div className="space-y-2 rounded border border-[#E7E7E0] bg-[#F7F6F2] p-3">
                <div className="font-semibold text-[#101B19]">
                  Map CSV Columns to Artwork Placeholders
                </div>
                {TEMPLATE_PLACEHOLDERS.map((ph) => (
                  <div
                    key={ph.key}
                    className="grid grid-cols-2 items-center gap-2"
                  >
                    <span className="text-[11px] text-[#747A75]">
                      {ph.label}
                    </span>
                    <Select
                      value={columnMapping[ph.key] || ""}
                      onChange={(e) => {
                        setMappingSaved(false);
                        setColumnMapping((prev) => ({
                          ...prev,
                          [ph.key]: e.target.value,
                        }));
                      }}
                      className="h-8 text-xs"
                    >
                      <option value="">-- Unmapped --</option>
                      {csvResult.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </Select>
                  </div>
                ))}
                <div className="flex items-center gap-3 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleSaveMapping()}
                  >
                    Save Column Mapping
                  </Button>
                  {mappingSaved && (
                    <span className="text-[11px] font-semibold text-[#658B73]">
                      Mapping saved
                    </span>
                  )}
                </div>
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
