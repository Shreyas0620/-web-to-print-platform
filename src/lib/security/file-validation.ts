import crypto from "crypto";
import path from "path";

export const MAX_ARTWORK_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export type AllowedArtworkExt = "pdf" | "svg" | "ai" | "png";

const ALLOWED_EXTENSIONS: Record<AllowedArtworkExt, string[]> = {
  pdf: ["application/pdf"],
  svg: ["image/svg+xml", "text/xml", "application/xml"],
  ai: ["application/postscript", "application/illustrator", "application/pdf"],
  png: ["image/png"],
};

/**
 * Validates file signature (magic bytes) to prevent spoofed extensions/MIME types.
 */
export function validateMagicBytes(
  buffer: Buffer,
  ext: AllowedArtworkExt
): boolean {
  if (buffer.length < 4) return false;

  switch (ext) {
    case "png": {
      // 89 50 4E 47 0D 0A 1A 0A
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    }
    case "pdf": {
      // %PDF-
      return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    }
    case "ai": {
      // Modern .ai files are PDF-based (%PDF-) or PostScript (%!PS-Adobe)
      const head = buffer.subarray(0, 12).toString("ascii");
      return head.startsWith("%PDF-") || head.startsWith("%!PS-Adobe");
    }
    case "svg": {
      const text = buffer
        .subarray(0, Math.min(buffer.length, 2048))
        .toString("utf8")
        .trimStart()
        .toLowerCase();
      return text.includes("<svg");
    }
    default:
      return false;
  }
}

export function isAllowedMimeAndExt(
  filename: string,
  mimeType: string
): { valid: boolean; ext?: AllowedArtworkExt } {
  const rawExt = path.extname(filename).replace(".", "").toLowerCase();
  if (rawExt !== "pdf" && rawExt !== "svg" && rawExt !== "ai" && rawExt !== "png") {
    return { valid: false };
  }
  const allowedMimes = ALLOWED_EXTENSIONS[rawExt];
  if (!allowedMimes.includes(mimeType.toLowerCase()) && mimeType !== "application/octet-stream") {
    return { valid: false };
  }
  return { valid: true, ext: rawExt };
}

export function generateSafeStorageFilename(ext: AllowedArtworkExt): string {
  const token = crypto.randomBytes(16).toString("hex");
  return `${Date.now()}-${token}.${ext}`;
}

export function computeSha256(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

/**
 * Strict SVG sanitizer: removes script tags, foreignObject, iframe/object/embed,
 * inline event handlers (on*=), and javascript:/data:text/html URIs.
 */
export function sanitizeSvgContent(svgRaw: string): string {
  let clean = svgRaw;

  // Strip XML processing instructions / DOCTYPE entities that could trigger XXE
  clean = clean.replace(/<!DOCTYPE[\s\S]*?>/gi, "");
  clean = clean.replace(/<!ENTITY[\s\S]*?>/gi, "");

  // Remove dangerous elements and their contents
  const dangerousTags = [
    "script",
    "foreignObject",
    "iframe",
    "object",
    "embed",
    "applet",
    "meta",
    "link",
  ];
  for (const tag of dangerousTags) {
    const pairRegex = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, "gi");
    const selfRegex = new RegExp(`<${tag}\\b[^>]*\\/?>`, "gi");
    clean = clean.replace(pairRegex, "");
    clean = clean.replace(selfRegex, "");
  }

  // Remove inline event handlers (onload, onclick, onerror, etc.)
  clean = clean.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // Neutralize javascript: and vbscript: URIs in href / xlink:href / src
  clean = clean.replace(
    /(href|xlink:href|src)\s*=\s*(?:"\s*(?:javascript|vbscript|data:text\/html)[^"]*"|'\s*(?:javascript|vbscript|data:text\/html)[^']*')/gi,
    '$1=""'
  );

  return clean.trim();
}
