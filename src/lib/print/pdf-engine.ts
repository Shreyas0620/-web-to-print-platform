import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import sharp from "sharp";
import type { CanvasDocument, CanvasObjectSpec } from "@/types/domain";

const MM_TO_PT = 72 / 25.4;
const MM_TO_IN = 1 / 25.4;

export interface PrintRenderOptions {
  orderNumber: string;
  productType: string;
  widthMm: number;
  heightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  dpi: number;
  canvasDocument: CanvasDocument;
  includeCropMarks?: boolean;
}

export interface RenderedPrintOutput {
  pdfBuffer: Buffer;
  pngBuffer: Buffer;
  pdfFilename: string;
  pngFilename: string;
  widthPx: number;
  heightPx: number;
}

export function buildDeterministicFilename(
  orderNumber: string,
  productType: string,
  ext: "pdf" | "png" | "zip",
  date = new Date()
): string {
  const safeOrder = orderNumber.replace(/[^a-zA-Z0-9_-]/g, "");
  const safeType = productType
    .replace(/[^a-zA-Z0-9]+/g, "")
    .slice(0, 24) || "Print";
  const dateStr = date.toISOString().slice(0, 10);
  return `${safeOrder}_${safeType}_${dateStr}_Final.${ext}`;
}

function parseHexColor(hex?: string): { r: number; g: number; b: number } {
  if (!hex || !hex.startsWith("#")) return { r: 0.09, g: 0.145, b: 0.12 };
  const clean = hex.replace("#", "");
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) / 255;
    const g = parseInt(clean[1] + clean[1], 16) / 255;
    const b = parseInt(clean[2] + clean[2], 16) / 255;
    return { r, g, b };
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return { r, g, b };
  }
  return { r: 0.09, g: 0.145, b: 0.12 };
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Computes shrink-to-fit font size and tracking so variable text never overflows its box.
 */
export function fitTextToBox(
  text: string,
  boxWidthPx: number,
  desiredFontSize: number,
  minFontSize = 10,
  maxFontSize = 160
): { fontSize: number; letterSpacing: number } {
  const clampedDesired = Math.min(Math.max(desiredFontSize, minFontSize), maxFontSize);
  const approxCharWidthFactor = 0.58;
  const maxLineLen = Math.max(
    1,
    ...text.split("\n").map((line) => line.length)
  );
  const requiredWidth = maxLineLen * clampedDesired * approxCharWidthFactor;

  if (requiredWidth <= boxWidthPx || boxWidthPx <= 0) {
    return { fontSize: clampedDesired, letterSpacing: 0 };
  }

  const scaled = Math.floor(boxWidthPx / (maxLineLen * approxCharWidthFactor));
  if (scaled >= minFontSize) {
    return { fontSize: scaled, letterSpacing: 0 };
  }

  // Apply negative horizontal tracking if still tight at minFontSize
  return { fontSize: minFontSize, letterSpacing: -0.5 };
}

/**
 * Generates high-resolution PDF (via pdf-lib) and high-resolution PNG (via sharp)
 * on the server from the saved CanvasDocument and physical print configuration.
 */
export async function generateProductionPrintFiles(
  options: PrintRenderOptions
): Promise<RenderedPrintOutput> {
  const totalWidthMm = options.widthMm + options.bleedMm * 2;
  const totalHeightMm = options.heightMm + options.bleedMm * 2;

  const pageWidthPt = totalWidthMm * MM_TO_PT;
  const pageHeightPt = totalHeightMm * MM_TO_PT;
  const bleedPt = options.bleedMm * MM_TO_PT;

  const widthPx = Math.max(100, Math.round(totalWidthMm * MM_TO_IN * options.dpi));
  const heightPx = Math.max(100, Math.round(totalHeightMm * MM_TO_IN * options.dpi));
  const bleedPx = Math.round(options.bleedMm * MM_TO_IN * options.dpi);

  const srcWidth = options.canvasDocument.widthPx || 600;
  const srcHeight =
    options.canvasDocument.heightPx ||
    Math.round(srcWidth * (options.heightMm / options.widthMm));

  const scalePtX = (options.widthMm * MM_TO_PT) / srcWidth;
  const scalePtY = (options.heightMm * MM_TO_PT) / srcHeight;

  // 1. Build High-Res PDF
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${options.orderNumber} — ${options.productType}`);
  pdfDoc.setCreator("Digital Heroes Print Engine");
  pdfDoc.setProducer("Digital Heroes Web-to-Print");

  const page = pdfDoc.addPage([pageWidthPt, pageHeightPt]);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Background fill across full bleed area
  const bg = parseHexColor(options.canvasDocument.background || "#FFFFFF");
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageWidthPt,
    height: pageHeightPt,
    color: rgb(bg.r, bg.g, bg.b),
  });

  for (const obj of options.canvasDocument.objects || []) {
    await drawObjectToPdf(
      pdfDoc,
      page,
      obj,
      bleedPt,
      pageHeightPt,
      scalePtX,
      scalePtY,
      fontRegular,
      fontBold
    );
  }

  // Crop marks at trim boundaries
  if (options.includeCropMarks !== false && options.bleedMm > 0) {
    const markColor = rgb(0.1, 0.1, 0.1);
    const len = Math.min(bleedPt * 0.8, 12);
    const trimRight = pageWidthPt - bleedPt;
    const trimTop = pageHeightPt - bleedPt;
    // Bottom-left
    page.drawLine({ start: { x: 0, y: bleedPt }, end: { x: len, y: bleedPt }, thickness: 0.5, color: markColor });
    page.drawLine({ start: { x: bleedPt, y: 0 }, end: { x: bleedPt, y: len }, thickness: 0.5, color: markColor });
    // Bottom-right
    page.drawLine({ start: { x: pageWidthPt - len, y: bleedPt }, end: { x: pageWidthPt, y: bleedPt }, thickness: 0.5, color: markColor });
    page.drawLine({ start: { x: trimRight, y: 0 }, end: { x: trimRight, y: len }, thickness: 0.5, color: markColor });
    // Top-left
    page.drawLine({ start: { x: 0, y: trimTop }, end: { x: len, y: trimTop }, thickness: 0.5, color: markColor });
    page.drawLine({ start: { x: bleedPt, y: pageHeightPt - len }, end: { x: bleedPt, y: pageHeightPt }, thickness: 0.5, color: markColor });
    // Top-right
    page.drawLine({ start: { x: pageWidthPt - len, y: trimTop }, end: { x: pageWidthPt, y: trimTop }, thickness: 0.5, color: markColor });
    page.drawLine({ start: { x: trimRight, y: pageHeightPt - len }, end: { x: trimRight, y: pageHeightPt }, thickness: 0.5, color: markColor });
  }

  const pdfBytes = await pdfDoc.save();
  const pdfBuffer = Buffer.from(pdfBytes);

  // 2. Build High-Res PNG via SVG -> Sharp rasterization
  const scalePxX = (widthPx - bleedPx * 2) / srcWidth;
  const scalePxY = (heightPx - bleedPx * 2) / srcHeight;
  const svgElements = (options.canvasDocument.objects || [])
    .map((obj) => renderObjectToSvg(obj, bleedPx, scalePxX, scalePxY))
    .join("\n");

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${widthPx}" height="${heightPx}" viewBox="0 0 ${widthPx} ${heightPx}">
    <rect x="0" y="0" width="${widthPx}" height="${heightPx}" fill="${escapeXml(options.canvasDocument.background || "#FFFFFF")}" />
    ${svgElements}
  </svg>`;

  const pngBuffer = await sharp(Buffer.from(svgMarkup))
    .png({ compressionLevel: 6 })
    .withMetadata({ density: options.dpi })
    .toBuffer();

  return {
    pdfBuffer,
    pngBuffer,
    pdfFilename: buildDeterministicFilename(options.orderNumber, options.productType, "pdf"),
    pngFilename: buildDeterministicFilename(options.orderNumber, options.productType, "png"),
    widthPx,
    heightPx,
  };
}

async function drawObjectToPdf(
  pdfDoc: PDFDocument,
  page: ReturnType<PDFDocument["addPage"]>,
  obj: CanvasObjectSpec,
  bleedPt: number,
  pageHeightPt: number,
  scaleX: number,
  scaleY: number,
  fontRegular: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  fontBold: Awaited<ReturnType<PDFDocument["embedFont"]>>
) {
  const x = bleedPt + (obj.left ?? 0) * scaleX;
  const objW = (obj.width ?? 100) * (obj.scaleX ?? 1) * scaleX;
  const objH = (obj.height ?? 40) * (obj.scaleY ?? 1) * scaleY;
  // PDF Y origin is bottom-left
  const yTop = pageHeightPt - bleedPt - (obj.top ?? 0) * scaleY;

  if (obj.type === "rect") {
    const fill = obj.fill && obj.fill !== "transparent" ? parseHexColor(obj.fill) : undefined;
    const stroke = obj.stroke ? parseHexColor(obj.stroke) : undefined;
    page.drawRectangle({
      x,
      y: yTop - objH,
      width: objW,
      height: objH,
      color: fill ? rgb(fill.r, fill.g, fill.b) : undefined,
      borderColor: stroke ? rgb(stroke.r, stroke.g, stroke.b) : undefined,
      borderWidth: obj.strokeWidth ? obj.strokeWidth * scaleX : 0,
    });
    return;
  }

  if (obj.type === "circle") {
    const fill = obj.fill && obj.fill !== "transparent" ? parseHexColor(obj.fill) : undefined;
    const radius = Math.min(objW, objH) / 2;
    page.drawCircle({
      x: x + radius,
      y: yTop - radius,
      size: radius,
      color: fill ? rgb(fill.r, fill.g, fill.b) : undefined,
    });
    return;
  }

  if ((obj.type === "textbox" || obj.type === "i-text" || obj.type === "text") && obj.text) {
    const desiredPt = (obj.fontSize ?? 24) * scaleY;
    const fitted = fitTextToBox(
      obj.text,
      objW,
      desiredPt,
      (obj.minFontSize ?? 8) * scaleY,
      (obj.maxFontSize ?? 200) * scaleY
    );
    const color = parseHexColor(obj.fill || "#17251F");
    const font = obj.fontWeight === "bold" || Number(obj.fontWeight) >= 600 ? fontBold : fontRegular;
    const lines = obj.text.split("\n");
    lines.forEach((line, idx) => {
      const lineY = yTop - fitted.fontSize - idx * fitted.fontSize * 1.2;
      if (lineY > 0) {
        page.drawText(line, {
          x,
          y: lineY,
          size: fitted.fontSize,
          font,
          color: rgb(color.r, color.g, color.b),
        });
      }
    });
    return;
  }

  if (obj.type === "image" && obj.src && obj.src.startsWith("data:image/png;base64,")) {
    try {
      const b64 = obj.src.split(",")[1];
      const img = await pdfDoc.embedPng(Buffer.from(b64, "base64"));
      page.drawImage(img, {
        x,
        y: yTop - objH,
        width: objW,
        height: objH,
      });
    } catch {
      // Skip malformed embedded image safely
    }
  }
}

function renderObjectToSvg(
  obj: CanvasObjectSpec,
  bleedPx: number,
  scaleX: number,
  scaleY: number
): string {
  const x = bleedPx + (obj.left ?? 0) * scaleX;
  const y = bleedPx + (obj.top ?? 0) * scaleY;
  const w = (obj.width ?? 100) * (obj.scaleX ?? 1) * scaleX;
  const h = (obj.height ?? 40) * (obj.scaleY ?? 1) * scaleY;

  if (obj.type === "rect") {
    const fill = obj.fill && obj.fill !== "transparent" ? obj.fill : "none";
    const stroke = obj.stroke || "none";
    const sw = (obj.strokeWidth ?? 0) * scaleX;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}" stroke-width="${sw}" />`;
  }

  if (obj.type === "circle") {
    const r = Math.min(w, h) / 2;
    const fill = obj.fill && obj.fill !== "transparent" ? obj.fill : "none";
    return `<circle cx="${x + r}" cy="${y + r}" r="${r}" fill="${escapeXml(fill)}" />`;
  }

  if ((obj.type === "textbox" || obj.type === "i-text" || obj.type === "text") && obj.text) {
    const desiredPx = (obj.fontSize ?? 24) * scaleY;
    const fitted = fitTextToBox(
      obj.text,
      w,
      desiredPx,
      (obj.minFontSize ?? 8) * scaleY,
      (obj.maxFontSize ?? 200) * scaleY
    );
    const fill = obj.fill || "#17251F";
    const anchor =
      obj.textAlign === "center" ? "middle" : obj.textAlign === "right" ? "end" : "start";
    const textX =
      obj.textAlign === "center" ? x + w / 2 : obj.textAlign === "right" ? x + w : x;
    const lines = obj.text.split("\n");
    return lines
      .map((line, i) => {
        const lineY = y + fitted.fontSize + i * fitted.fontSize * 1.2;
        return `<text x="${textX}" y="${lineY}" font-family="Arial, sans-serif" font-size="${fitted.fontSize}" font-weight="${escapeXml(String(obj.fontWeight || "normal"))}" fill="${escapeXml(fill)}" text-anchor="${anchor}" letter-spacing="${fitted.letterSpacing}">${escapeXml(line)}</text>`;
      })
      .join("\n");
  }

  return "";
}
