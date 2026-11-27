"use client";

import dynamic from "next/dynamic";
import type { CanvasDocument, Product } from "@/types/domain";

const ArtworkUploader = dynamic(
  () =>
    import("@/components/designer/artwork-uploader").then(
      (mod) => mod.ArtworkUploader
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-44 rounded-lg border border-[#E7E7E0] bg-white p-6 text-xs text-[#747A75]">
        Loading upload &amp; CSV merge tools...
      </div>
    ),
  }
);

const FabricDesigner = dynamic(
  () =>
    import("@/components/designer/fabric-designer").then(
      (mod) => mod.FabricDesigner
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[560px] items-center justify-center rounded-lg border border-[#E7E7E0] bg-white text-sm text-[#747A75]">
        Loading Web-to-Print Canvas Studio...
      </div>
    ),
  }
);

export function DesignerWorkspaceClient({
  product,
  templates,
  initialDesign,
}: {
  product: Product;
  templates: Array<{
    id: string;
    name: string;
    description: string | null;
    canvas_json: CanvasDocument;
  }>;
  initialDesign?: {
    id: string;
    title: string;
    width_mm: number;
    height_mm: number;
    canvas_json: CanvasDocument;
  } | null;
}) {
  return (
    <div className="space-y-8">
      <FabricDesigner
        product={product}
        templates={templates}
        initialDesign={initialDesign}
      />
      <ArtworkUploader
        productId={product.id}
        supportsVariableData={product.supports_variable_data}
      />
    </div>
  );
}
