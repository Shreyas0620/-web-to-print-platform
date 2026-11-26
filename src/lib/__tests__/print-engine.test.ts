// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  buildDeterministicFilename,
  generateProductionPrintFiles,
} from "@/lib/print/pdf-engine";

describe("Server-Side Print-File Engine", () => {
  it("generates deterministic filenames", () => {
    const name = buildDeterministicFilename(
      "DH-1001",
      "Labels & Stickers",
      "pdf",
      new Date("2026-11-27T00:00:00Z")
    );
    expect(name).toBe("DH-1001_LabelsStickers_2026-11-27_Final.pdf");
  });

  it("renders valid high-resolution PDF and PNG buffers", async () => {
    const output = await generateProductionPrintFiles({
      orderNumber: "DH-1001",
      productType: "Labels",
      widthMm: 80,
      heightMm: 80,
      bleedMm: 3,
      safeMarginMm: 5,
      dpi: 300,
      canvasDocument: {
        background: "#F7F6F2",
        widthPx: 600,
        heightPx: 600,
        objects: [
          {
            type: "rect",
            left: 20,
            top: 20,
            width: 560,
            height: 560,
            fill: "#17251F",
          },
          {
            type: "textbox",
            left: 50,
            top: 250,
            width: 500,
            text: "DIGITAL HEROES",
            fontSize: 36,
            fontWeight: "bold",
            fill: "#F7F6F2",
            textAlign: "center",
          },
        ],
      },
    });

    expect(output.pdfBuffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(output.pngBuffer[0]).toBe(0x89);
    expect(output.pngBuffer[1]).toBe(0x50);
    expect(output.widthPx).toBeGreaterThan(900);
    expect(output.heightPx).toBeGreaterThan(900);
  }, 20000);
});
