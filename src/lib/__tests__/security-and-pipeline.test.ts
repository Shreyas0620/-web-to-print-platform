import { describe, it, expect } from "vitest";
import {
  sanitizeSvgContent,
  validateMagicBytes,
} from "@/lib/security/file-validation";
import { validateCanvasGeometry } from "@/lib/validation/schemas";
import { parseAndValidateCsv } from "@/lib/print/csv-merge";
import { validateOrderTransition } from "@/lib/orders/pipeline";
import { fitTextToBox } from "@/lib/print/pdf-engine";

describe("Security & File Validation", () => {
  it("validates PNG and PDF magic bytes and rejects spoofed buffers", () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const pdfHeader = Buffer.from("%PDF-1.7\n");
    const fakeHeader = Buffer.from("MZ-fake-executable");

    expect(validateMagicBytes(pngHeader, "png")).toBe(true);
    expect(validateMagicBytes(pdfHeader, "pdf")).toBe(true);
    expect(validateMagicBytes(fakeHeader, "png")).toBe(false);
    expect(validateMagicBytes(fakeHeader, "pdf")).toBe(false);
  });

  it("strips dangerous scripts and event handlers from SVG", () => {
    const unsafe = `<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>evil()</script><rect width="10" height="10" onclick="steal()"/><a href="javascript:alert(2)">link</a></svg>`;
    const clean = sanitizeSvgContent(unsafe);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onload=");
    expect(clean).not.toContain("onclick=");
    expect(clean).not.toContain("javascript:");
  });
});

describe("Designer Print-Area Constraints", () => {
  it("rejects elements positioned outside allowed printable & bleed bounds", () => {
    const outOfBounds = validateCanvasGeometry(
      [{ type: "rect", left: 700, top: 10, width: 100, height: 50 }],
      600,
      400,
      12
    );
    expect(outOfBounds.valid).toBe(false);

    const insideBounds = validateCanvasGeometry(
      [{ type: "rect", left: 20, top: 20, width: 100, height: 50 }],
      600,
      400,
      12
    );
    expect(insideBounds.valid).toBe(true);
  });
});

describe("CSV Variable-Data & Shrink-to-Fit", () => {
  it("parses CSV, neutralizes formula injection, and flags missing required fields", () => {
    const csv = `bib_number,name,category\n1001,Alex,Open\n1002,=cmd|calc,Junior\n,MissingBib,Elite`;
    const result = parseAndValidateCsv(csv, ["bib_number", "name"]);

    expect(result.rows).toHaveLength(2);
    expect(result.rows[1].name).toBe("'=cmd|calc");
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0].rowIndex).toBe(3);
  });

  it("shrinks font size when text exceeds container width", () => {
    const fitted = fitTextToBox("ALEXANDER MONTGOMERY-SMITH", 120, 48, 10, 60);
    expect(fitted.fontSize).toBeLessThan(48);
    expect(fitted.fontSize).toBeGreaterThanOrEqual(10);
  });
});

describe("Production Pipeline Gates", () => {
  it("blocks entry into PRODUCTION unless payment is paid AND proof is approved", () => {
    const unpaid = validateOrderTransition({
      fromStatus: "PROOF",
      toStatus: "PRODUCTION",
      paymentStatus: "pending",
      latestProofStatus: "approved",
    });
    expect(unpaid.allowed).toBe(false);

    const unapproved = validateOrderTransition({
      fromStatus: "PROOF",
      toStatus: "PRODUCTION",
      paymentStatus: "paid",
      latestProofStatus: "pending_review",
    });
    expect(unapproved.allowed).toBe(false);

    const valid = validateOrderTransition({
      fromStatus: "PROOF",
      toStatus: "PRODUCTION",
      paymentStatus: "paid",
      latestProofStatus: "approved",
    });
    expect(valid.allowed).toBe(true);
  });

  it("rejects invalid backward/skipping transitions", () => {
    const skip = validateOrderTransition({
      fromStatus: "ORDER",
      toStatus: "COMPLETED",
      paymentStatus: "paid",
      latestProofStatus: "approved",
    });
    expect(skip.allowed).toBe(false);
  });
});
