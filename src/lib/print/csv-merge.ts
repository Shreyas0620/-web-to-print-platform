import Papa from "papaparse";
import archiver from "archiver";
import { PassThrough } from "stream";
import type { CanvasDocument } from "@/types/domain";
import { generateProductionPrintFiles } from "@/lib/print/pdf-engine";

export const MAX_CSV_ROWS = 500;
export const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB

export interface ParsedCsvResult {
  headers: string[];
  rows: Record<string, string>[];
  invalidRows: { rowIndex: number; reason: string }[];
}

export function sanitizeCsvCell(value: string): string {
  const trimmed = value.trim();
  // Prevent CSV formula injection (=, +, -, @)
  if (/^[=+\-@]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

export function parseAndValidateCsv(
  csvText: string,
  requiredFields: string[] = []
): ParsedCsvResult {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const headers = parsed.meta.fields ?? [];
  if (headers.length === 0) {
    throw new Error("CSV file contains no header columns.");
  }

  if (parsed.data.length === 0) {
    throw new Error("CSV file contains no data rows.");
  }

  if (parsed.data.length > MAX_CSV_ROWS) {
    throw new Error(`CSV exceeds maximum allowed rows (${MAX_CSV_ROWS}).`);
  }

  const rows: Record<string, string>[] = [];
  const invalidRows: { rowIndex: number; reason: string }[] = [];

  parsed.data.forEach((rawRow, idx) => {
    const cleanRow: Record<string, string> = {};
    for (const key of headers) {
      cleanRow[key] = sanitizeCsvCell(String(rawRow[key] ?? ""));
    }

    const missing = requiredFields.filter((f) => !cleanRow[f]);
    if (missing.length > 0) {
      invalidRows.push({
        rowIndex: idx + 1,
        reason: `Missing required values: ${missing.join(", ")}`,
      });
    } else {
      rows.push(cleanRow);
    }
  });

  return { headers, rows, invalidRows };
}

export function applyRowToCanvas(
  template: CanvasDocument,
  row: Record<string, string>,
  columnMapping: Record<string, string>
): CanvasDocument {
  const cloned: CanvasDocument = JSON.parse(JSON.stringify(template));
  cloned.objects = (cloned.objects || []).map((obj) => {
    if (!obj.text) return obj;
    let updatedText = obj.text;

    // Replace {{placeholder}} tokens using mapping or direct column name
    updatedText = updatedText.replace(/\{\{([^}]+)\}\}/g, (_, token: string) => {
      const cleanToken = token.trim();
      const mappedCol = columnMapping[cleanToken] || cleanToken;
      return row[mappedCol] ?? "";
    });

    if (obj.dataField) {
      const mappedCol = columnMapping[obj.dataField] || obj.dataField;
      if (row[mappedCol] !== undefined) {
        updatedText = row[mappedCol];
      }
    }

    return { ...obj, text: updatedText };
  });
  return cloned;
}

export async function generateVariableDataZip(params: {
  orderNumber: string;
  productType: string;
  widthMm: number;
  heightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  dpi: number;
  template: CanvasDocument;
  rows: Record<string, string>[];
  columnMapping: Record<string, string>;
}): Promise<Buffer> {
  const archive = archiver("zip", { zlib: { level: 6 } });
  const stream = new PassThrough();
  const chunks: Buffer[] = [];

  stream.on("data", (chunk: Buffer) => chunks.push(chunk));

  const archiveFinished = new Promise<Buffer>((resolve, reject) => {
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    archive.on("error", reject);
  });

  archive.pipe(stream);

  for (let i = 0; i < params.rows.length; i++) {
    const row = params.rows[i];
    const mergedCanvas = applyRowToCanvas(
      params.template,
      row,
      params.columnMapping
    );

    const rowLabel =
      row.bib_number || row.id || String(i + 1).padStart(4, "0");

    const rendered = await generateProductionPrintFiles({
      orderNumber: `${params.orderNumber}-ROW-${rowLabel}`,
      productType: params.productType,
      widthMm: params.widthMm,
      heightMm: params.heightMm,
      bleedMm: params.bleedMm,
      safeMarginMm: params.safeMarginMm,
      dpi: params.dpi,
      canvasDocument: mergedCanvas,
    });

    archive.append(rendered.pdfBuffer, {
      name: `row_${String(i + 1).padStart(4, "0")}_${rowLabel}.pdf`,
    });
  }

  await archive.finalize();
  return archiveFinished;
}
