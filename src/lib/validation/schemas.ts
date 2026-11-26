import { z } from "zod";

export const productConfigSchema = z.object({
  productId: z.string().uuid(),
  widthMm: z.number().finite().positive().max(2000),
  heightMm: z.number().finite().positive().max(2000),
  unit: z.enum(["mm", "cm", "in"]).default("mm"),
  orientation: z.enum(["portrait", "landscape"]).default("portrait"),
  materialCode: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(100000),
  finishingCodes: z.array(z.string().max(64)).max(10).default([]),
  customNotes: z.string().max(1000).optional(),
});

export const canvasObjectSchema = z.object({
  type: z.string().min(1).max(40),
  left: z.number().finite().optional(),
  top: z.number().finite().optional(),
  width: z.number().finite().nonnegative().optional(),
  height: z.number().finite().nonnegative().optional(),
  scaleX: z.number().finite().positive().max(100).optional(),
  scaleY: z.number().finite().positive().max(100).optional(),
  angle: z.number().finite().min(-360).max(360).optional(),
  text: z.string().max(2000).optional(),
  fontSize: z.number().finite().min(4).max(400).optional(),
  fontFamily: z.string().max(80).optional(),
  fontWeight: z.union([z.string(), z.number()]).optional(),
  fill: z.string().max(64).optional(),
  stroke: z.string().max(64).optional(),
  strokeWidth: z.number().finite().min(0).max(100).optional(),
  textAlign: z.string().max(20).optional(),
  src: z.string().max(2000000).optional(),
  dataField: z.string().max(64).optional(),
  minFontSize: z.number().finite().min(4).max(200).optional(),
  maxFontSize: z.number().finite().min(4).max(400).optional(),
  charSpacing: z.number().finite().min(-200).max(1000).optional(),
});

export const saveDesignSchema = z.object({
  designId: z.string().uuid().optional(),
  productId: z.string().uuid(),
  templateId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1).max(120),
  widthMm: z.number().finite().positive().max(2000),
  heightMm: z.number().finite().positive().max(2000),
  configuration: z.record(z.unknown()).default({}),
  canvasJson: z.object({
    version: z.string().optional(),
    background: z.string().max(32).optional(),
    widthPx: z.number().finite().positive().optional(),
    heightPx: z.number().finite().positive().optional(),
    objects: z.array(canvasObjectSchema).max(250),
  }),
  previewDataUrl: z.string().max(2000000).optional(),
});

export const checkoutSchema = z.object({
  productId: z.string().uuid(),
  designId: z.string().uuid().nullable().optional(),
  uploadedFileId: z.string().uuid().nullable().optional(),
  variableDataJobId: z.string().uuid().nullable().optional(),
  configuration: productConfigSchema,
  billingDetails: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(180),
    phone: z.string().trim().min(6).max(30),
    company: z.string().trim().max(120).optional(),
    addressLine1: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(3).max(20),
    country: z.string().trim().min(2).max(80).default("India"),
    gstNumber: z.string().trim().max(30).optional(),
  }),
  shippingDetails: z.object({
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(6).max(30),
    addressLine1: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(3).max(20),
    country: z.string().trim().min(2).max(80).default("India"),
  }),
  paymentMethod: z.enum(["stripe", "dev_test"]).default("stripe"),
  notes: z.string().max(1000).optional(),
});

export const proofDecisionSchema = z.object({
  decision: z.enum(["approved", "revision_requested"]),
  comment: z.string().trim().max(1500).optional(),
});

export const orderTransitionSchema = z.object({
  toStatus: z.enum([
    "QUOTE",
    "ORDER",
    "ARTWORK",
    "PROOF",
    "PRODUCTION",
    "COMPLETED",
    "CANCELLED",
  ]),
  note: z.string().trim().max(500).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(180),
  company: z.string().trim().max(120).optional(),
  divisionSlug: z.string().trim().max(64).optional(),
  message: z.string().trim().min(10).max(2000),
});

export const createProductSchema = z.object({
  divisionId: z.string().uuid(),
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().min(10).max(2000),
  basePrice: z.number().finite().nonnegative(),
  setupFee: z.number().finite().nonnegative().default(0),
  minWidthMm: z.number().finite().positive().default(20),
  maxWidthMm: z.number().finite().positive().default(1000),
  minHeightMm: z.number().finite().positive().default(20),
  maxHeightMm: z.number().finite().positive().default(1000),
  defaultWidthMm: z.number().finite().positive().default(100),
  defaultHeightMm: z.number().finite().positive().default(100),
  minQuantity: z.number().int().min(1).default(1),
  maxQuantity: z.number().int().min(1).default(50000),
  bleedMm: z.number().finite().min(0).max(25).default(3),
  safeMarginMm: z.number().finite().min(0).max(50).default(5),
  printDpi: z.number().int().min(72).max(1200).default(300),
  supportsVariableData: z.boolean().default(false),
  isActive: z.boolean().default(true),
  imageUrl: z.string().url().optional(),
});

/**
 * Validates that all artwork objects lie within the allowed printable bounds
 * (including bleed tolerance) so unprintable geometry cannot be submitted.
 */
export function validateCanvasGeometry(
  objects: z.infer<typeof canvasObjectSchema>[],
  canvasWidthPx: number,
  canvasHeightPx: number,
  bleedPx = 12
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  objects.forEach((obj, idx) => {
    const left = obj.left ?? 0;
    const top = obj.top ?? 0;
    const width = (obj.width ?? 0) * (obj.scaleX ?? 1);
    const height = (obj.height ?? 0) * (obj.scaleY ?? 1);

    if (
      left < -bleedPx ||
      top < -bleedPx ||
      left + width > canvasWidthPx + bleedPx * 2 ||
      top + height > canvasHeightPx + bleedPx * 2
    ) {
      errors.push(
        `Element #${idx + 1} (${obj.type}) extends outside the allowed printable & bleed zone.`
      );
    }

    if (obj.fontSize !== undefined && (obj.fontSize < 4 || obj.fontSize > 400)) {
      errors.push(`Element #${idx + 1} font size (${obj.fontSize}px) is out of printable range (4–400px).`);
    }
  });

  return { valid: errors.length === 0, errors };
}
