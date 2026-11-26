export type AppRole = "customer" | "admin";

export type OrderStatus =
  | "QUOTE"
  | "ORDER"
  | "ARTWORK"
  | "PROOF"
  | "PRODUCTION"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus =
  | "pending"
  | "processing"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded";

export type ProofStatus =
  | "pending_review"
  | "approved"
  | "revision_requested"
  | "superseded";

export type DimensionUnit = "mm" | "cm" | "in";

export interface FinishingOption {
  code: string;
  label: string;
  ratePerUnit: number;
}

export interface Division {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_tagline: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface ProductMaterial {
  id: string;
  product_id: string;
  name: string;
  code: string;
  description: string | null;
  rate_per_sq_cm: number;
  thickness_mm: number | null;
  finish_type: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface Product {
  id: string;
  division_id: string;
  division?: Division;
  name: string;
  slug: string;
  description: string;
  images: string[];
  base_price: number;
  setup_fee: number;
  min_width_mm: number;
  max_width_mm: number;
  min_height_mm: number;
  max_height_mm: number;
  default_width_mm: number;
  default_height_mm: number;
  min_quantity: number;
  max_quantity: number;
  bleed_mm: number;
  safe_margin_mm: number;
  print_dpi: number;
  supported_orientations: string[];
  supported_units: DimensionUnit[];
  finishing_options: FinishingOption[];
  config_schema: { fields?: string[] };
  supports_variable_data: boolean;
  is_active: boolean;
  materials?: ProductMaterial[];
}

export interface VolumeDiscountTier {
  min_quantity: number;
  max_quantity: number | null;
  discount_percent: number;
}

export interface CurrencyConfig {
  code: string;
  symbol: string;
  locale: string;
}

export interface TaxConfig {
  label: string;
  rate: number;
  inclusive_display: boolean;
}

export interface PricingInput {
  basePrice: number;
  setupFee: number;
  widthMm: number;
  heightMm: number;
  materialRatePerSqCm: number;
  quantity: number;
  finishingRatesPerUnit: number[];
  discountTiers: VolumeDiscountTier[];
  taxRate: number;
}

export interface PricingBreakdown {
  areaSqCm: number;
  baseCost: number;
  materialCost: number;
  finishingCost: number;
  setupFee: number;
  subtotalBeforeDiscount: number;
  discountPercent: number;
  discountAmount: number;
  taxableSubtotal: number;
  taxRate: number;
  taxAmount: number;
  totalPayable: number;
  unitPriceInclusive: number;
  unitPriceExclusive: number;
}

export interface ProductConfiguration {
  productId: string;
  widthMm: number;
  heightMm: number;
  unit: DimensionUnit;
  orientation: "portrait" | "landscape";
  materialCode: string;
  quantity: number;
  finishingCodes: string[];
  customNotes?: string;
}

export interface CanvasObjectSpec {
  type: string;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  scaleX?: number;
  scaleY?: number;
  angle?: number;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string | number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  textAlign?: string;
  src?: string;
  dataField?: string;
  minFontSize?: number;
  maxFontSize?: number;
  charSpacing?: number;
}

export interface CanvasDocument {
  version?: string;
  background?: string;
  widthPx?: number;
  heightPx?: number;
  objects: CanvasObjectSpec[];
}
