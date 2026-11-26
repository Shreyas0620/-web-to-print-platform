"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as fabric from "fabric";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Circle,
  Eye,
  Grid,
  ImagePlus,
  Layers,
  Palette,
  RotateCcw,
  Save,
  Square,
  Trash2,
  Type,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button, Input, Select, Badge } from "@/components/ui/primitives";
import { useCart } from "@/components/providers/cart-provider";
import type { CanvasDocument, Product } from "@/types/domain";

interface TemplateRecord {
  id: string;
  name: string;
  description: string | null;
  canvas_json: CanvasDocument;
}

interface FabricDesignerProps {
  product: Product;
  templates: TemplateRecord[];
  initialDesign?: {
    id: string;
    title: string;
    width_mm: number;
    height_mm: number;
    canvas_json: CanvasDocument;
  } | null;
}

export function FabricDesigner({
  product,
  templates,
  initialDesign,
}: FabricDesignerProps) {
  const router = useRouter();
  const { item: cartItem, setItem: setCartItem } = useCart();

  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const historyRef = useRef<string[]>([]);
  const historyIdxRef = useRef<number>(-1);
  const isRestoringRef = useRef<boolean>(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const widthMm =
    initialDesign?.width_mm ??
    cartItem?.configuration?.widthMm ??
    product.default_width_mm;
  const heightMm =
    initialDesign?.height_mm ??
    cartItem?.configuration?.heightMm ??
    product.default_height_mm;

  const canvasWidthPx = 600;
  const canvasHeightPx = Math.max(
    220,
    Math.round(canvasWidthPx * (heightMm / widthMm))
  );
  const bleedPx = Math.round((product.bleed_mm / widthMm) * canvasWidthPx);
  const safePx = Math.round((product.safe_margin_mm / widthMm) * canvasWidthPx);

  const [designId, setDesignId] = useState<string | undefined>(initialDesign?.id);
  const [title, setTitle] = useState<string>(
    initialDesign?.title ?? `${product.name} Design`
  );
  const [leftTab, setLeftTab] = useState<
    "add" | "templates" | "background" | "layers"
  >("add");
  const [bgColor, setBgColor] = useState<string>(
    initialDesign?.canvas_json?.background || "#FFFFFF"
  );
  const [zoom, setZoom] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [layers, setLayers] = useState<{ id: number; label: string; type: string }[]>([]);

  // Selected object inspector state
  const [selectedProps, setSelectedProps] = useState<{
    type: string;
    left: number;
    top: number;
    width: number;
    height: number;
    angle: number;
    text?: string;
    fontSize?: number;
    fontFamily?: string;
    fill?: string;
    textAlign?: string;
  } | null>(null);

  const syncLayers = useCallback((canvas: fabric.Canvas) => {
    const objs = canvas.getObjects();
    setLayers(
      objs.map((o, idx) => ({
        id: idx,
        type: o.type || "object",
        label:
          (o as fabric.Textbox).text?.slice(0, 22) ||
          `${o.type || "Element"} #${idx + 1}`,
      }))
    );
  }, []);

  const pushHistory = useCallback((canvas: fabric.Canvas) => {
    if (isRestoringRef.current) return;
    const json = JSON.stringify(canvas.toJSON());
    const nextHistory = historyRef.current.slice(0, historyIdxRef.current + 1);
    nextHistory.push(json);
    if (nextHistory.length > 40) nextHistory.shift();
    historyRef.current = nextHistory;
    historyIdxRef.current = nextHistory.length - 1;
  }, []);

  const clampToPrintArea = useCallback(
    (obj: fabric.FabricObject) => {
      const bound = obj.getBoundingRect();
      const minX = -bleedPx;
      const minY = -bleedPx;
      const maxX = canvasWidthPx + bleedPx;
      const maxY = canvasHeightPx + bleedPx;

      let nextLeft = obj.left ?? 0;
      let nextTop = obj.top ?? 0;

      if (bound.left < minX) nextLeft += minX - bound.left;
      if (bound.top < minY) nextTop += minY - bound.top;
      if (bound.left + bound.width > maxX) {
        nextLeft -= bound.left + bound.width - maxX;
      }
      if (bound.top + bound.height > maxY) {
        nextTop -= bound.top + bound.height - maxY;
      }

      obj.set({ left: nextLeft, top: nextTop });
      obj.setCoords();
    },
    [bleedPx, canvasWidthPx, canvasHeightPx]
  );

  const syncSelected = useCallback((canvas: fabric.Canvas) => {
    const active = canvas.getActiveObject();
    if (!active) {
      setSelectedProps(null);
      return;
    }
    const isText =
      active.type === "textbox" ||
      active.type === "i-text" ||
      active.type === "text";
    const tb = active as fabric.Textbox;
    setSelectedProps({
      type: active.type || "object",
      left: Math.round(active.left ?? 0),
      top: Math.round(active.top ?? 0),
      width: Math.round((active.width ?? 0) * (active.scaleX ?? 1)),
      height: Math.round((active.height ?? 0) * (active.scaleY ?? 1)),
      angle: Math.round(active.angle ?? 0),
      text: isText ? tb.text : undefined,
      fontSize: isText ? tb.fontSize : undefined,
      fontFamily: isText ? tb.fontFamily : undefined,
      fill: typeof active.fill === "string" ? active.fill : "#17251F",
      textAlign: isText ? tb.textAlign : undefined,
    });
  }, []);

  const saveToServer = useCallback(
    async (silent = false) => {
      const canvas = fabricRef.current;
      if (!canvas) return null;

      setSaveStatus("saving");
      setStatusMessage("");
      try {
        const rawJson = canvas.toJSON() as {
          version?: string;
          objects?: Array<Record<string, unknown>>;
        };
        const payload = {
          designId,
          productId: product.id,
          title: title || `${product.name} Design`,
          widthMm,
          heightMm,
          configuration: cartItem?.configuration ?? {
            productId: product.id,
            widthMm,
            heightMm,
            unit: "mm",
            orientation: widthMm > heightMm ? "landscape" : "portrait",
            materialCode: product.materials?.[0]?.code ?? "standard",
            quantity: Math.max(product.min_quantity, 50),
            finishingCodes: [],
          },
          canvasJson: {
            version: rawJson.version || "6.0.0",
            background: bgColor,
            widthPx: canvasWidthPx,
            heightPx: canvasHeightPx,
            objects: rawJson.objects ?? [],
          },
          previewDataUrl: canvas.toDataURL({ format: "png", multiplier: 1 }),
        };

        const res = await fetch("/api/designs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          setSaveStatus("error");
          if (!silent) {
            setStatusMessage(
              res.status === 401
                ? "Sign in to save designs to your account."
                : data.error || "Could not save design."
            );
          }
          return null;
        }

        setDesignId(data.design.id);
        setSaveStatus("saved");
        setStatusMessage("Saved");
        return data.design as { id: string; preview_data_url?: string };
      } catch {
        setSaveStatus("error");
        if (!silent) setStatusMessage("Save failed.");
        return null;
      }
    },
    [
      designId,
      product,
      title,
      widthMm,
      heightMm,
      cartItem,
      bgColor,
      canvasWidthPx,
      canvasHeightPx,
    ]
  );

  const scheduleAutosave = useCallback(() => {
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      void saveToServer(true);
    }, 2500);
  }, [saveToServer]);

  useEffect(() => {
    if (!canvasElRef.current) return;

    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: canvasWidthPx,
      height: canvasHeightPx,
      backgroundColor: bgColor,
      preserveObjectStacking: true,
    });
    fabricRef.current = canvas;

    if (initialDesign?.canvas_json) {
      isRestoringRef.current = true;
      canvas.loadFromJSON(initialDesign.canvas_json).then(() => {
        canvas.backgroundColor =
          initialDesign.canvas_json.background || "#FFFFFF";
        canvas.renderAll();
        isRestoringRef.current = false;
        pushHistory(canvas);
        syncLayers(canvas);
      });
    } else {
      const starterText = new fabric.Textbox("DIGITAL HEROES", {
        left: safePx + 20,
        top: Math.round(canvasHeightPx / 2 - 22),
        width: canvasWidthPx - (safePx + 20) * 2,
        fontSize: 30,
        fontFamily: "Space Grotesk",
        fontWeight: "bold",
        fill: "#17251F",
        textAlign: "center",
      });
      canvas.add(starterText);
      pushHistory(canvas);
      syncLayers(canvas);
    }

    canvas.on("object:moving", (e) => {
      if (e.target) clampToPrintArea(e.target);
      syncSelected(canvas);
    });
    canvas.on("object:scaling", (e) => {
      if (e.target) clampToPrintArea(e.target);
      syncSelected(canvas);
    });
    canvas.on("object:modified", () => {
      pushHistory(canvas);
      syncLayers(canvas);
      syncSelected(canvas);
      scheduleAutosave();
    });
    canvas.on("selection:created", () => syncSelected(canvas));
    canvas.on("selection:updated", () => syncSelected(canvas));
    canvas.on("selection:cleared", () => setSelectedProps(null));

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      canvas.dispose();
      fabricRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasWidthPx, canvasHeightPx]);

  const handleUndo = () => {
    const canvas = fabricRef.current;
    if (!canvas || historyIdxRef.current <= 0) return;
    historyIdxRef.current -= 1;
    isRestoringRef.current = true;
    canvas.loadFromJSON(JSON.parse(historyRef.current[historyIdxRef.current])).then(() => {
      canvas.renderAll();
      isRestoringRef.current = false;
      syncLayers(canvas);
      syncSelected(canvas);
    });
  };

  const handleRedo = () => {
    const canvas = fabricRef.current;
    if (
      !canvas ||
      historyIdxRef.current >= historyRef.current.length - 1
    )
      return;
    historyIdxRef.current += 1;
    isRestoringRef.current = true;
    canvas.loadFromJSON(JSON.parse(historyRef.current[historyIdxRef.current])).then(() => {
      canvas.renderAll();
      isRestoringRef.current = false;
      syncLayers(canvas);
      syncSelected(canvas);
    });
  };

  const addText = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const tb = new fabric.Textbox("Double-click to edit", {
      left: safePx + 24,
      top: safePx + 24,
      width: 240,
      fontSize: 24,
      fontFamily: "Inter",
      fill: "#17251F",
    });
    canvas.add(tb);
    canvas.setActiveObject(tb);
    canvas.renderAll();
    pushHistory(canvas);
    syncLayers(canvas);
  };

  const addShape = (shape: "rect" | "circle") => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const obj =
      shape === "rect"
        ? new fabric.Rect({
            left: safePx + 30,
            top: safePx + 30,
            width: 120,
            height: 80,
            fill: "#658B73",
          })
        : new fabric.Circle({
            left: safePx + 30,
            top: safePx + 30,
            radius: 45,
            fill: "#C78952",
          });
    canvas.add(obj);
    canvas.setActiveObject(obj);
    canvas.renderAll();
    pushHistory(canvas);
    syncLayers(canvas);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const canvas = fabricRef.current;
    if (!file || !canvas) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      fabric.FabricImage.fromURL(dataUrl).then((img) => {
        const maxW = canvasWidthPx * 0.5;
        if ((img.width ?? 1) > maxW) {
          img.scaleToWidth(maxW);
        }
        img.set({ left: safePx + 20, top: safePx + 20 });
        canvas.add(img);
        canvas.setActiveObject(img);
        canvas.renderAll();
        pushHistory(canvas);
        syncLayers(canvas);
      });
    };
    reader.readAsDataURL(file);
  };

  const applyTemplate = (tpl: TemplateRecord) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    isRestoringRef.current = true;
    canvas.loadFromJSON(tpl.canvas_json).then(() => {
      if (tpl.canvas_json.background) {
        setBgColor(tpl.canvas_json.background);
        canvas.backgroundColor = tpl.canvas_json.background;
      }
      canvas.renderAll();
      isRestoringRef.current = false;
      pushHistory(canvas);
      syncLayers(canvas);
    });
  };

  const updateActiveProp = (patch: Record<string, unknown>) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;

    if (typeof patch.fontSize === "number") {
      patch.fontSize = Math.min(200, Math.max(8, patch.fontSize));
    }

    active.set(patch);
    clampToPrintArea(active);
    canvas.renderAll();
    syncSelected(canvas);
    pushHistory(canvas);
    scheduleAutosave();
  };

  const deleteSelected = () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;
    canvas.remove(active);
    canvas.discardActiveObject();
    canvas.renderAll();
    setSelectedProps(null);
    pushHistory(canvas);
    syncLayers(canvas);
  };

  const handleContinueToCheckout = async () => {
    const saved = await saveToServer(false);
    const canvas = fabricRef.current;
    const preview =
      saved?.preview_data_url ||
      (canvas ? canvas.toDataURL({ format: "png", multiplier: 1 }) : null);

    setCartItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      divisionName: product.division?.name ?? "Print",
      configuration: cartItem?.configuration ?? {
        productId: product.id,
        widthMm,
        heightMm,
        unit: "mm",
        orientation: widthMm > heightMm ? "landscape" : "portrait",
        materialCode: product.materials?.[0]?.code ?? "standard",
        quantity: Math.max(product.min_quantity, 50),
        finishingCodes: [],
      },
      designId: saved?.id ?? designId ?? null,
      artworkTitle: title,
      previewDataUrl: preview,
    });
    router.push("/checkout");
  };

  return (
    <div className="flex flex-col border border-[#E7E7E0] rounded-lg bg-white overflow-hidden">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E7E0] bg-[#F7F6F2] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-8 w-52 text-xs font-semibold"
            aria-label="Design title"
          />
          <Badge tone="neutral">
            {widthMm} × {heightMm} mm · {product.bleed_mm}mm bleed
          </Badge>
          {saveStatus === "saving" && (
            <span className="text-xs text-[#747A75]">Saving...</span>
          )}
          {saveStatus === "saved" && (
            <span className="text-xs font-medium text-[#658B73]">
              {statusMessage || "Saved"}
            </span>
          )}
          {saveStatus === "error" && (
            <span className="text-xs text-red-700">{statusMessage}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleUndo} title="Undo">
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleRedo} title="Redo">
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void saveToServer(false)}
          >
            <Save className="h-3.5 w-3.5" /> Save
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (fabricRef.current) {
                setPreviewUrl(
                  fabricRef.current.toDataURL({ format: "png", multiplier: 1.5 })
                );
                setPreviewOpen(true);
              }
            }}
          >
            <Eye className="h-3.5 w-3.5" /> Preview
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              fabricRef.current?.clear();
              if (fabricRef.current) {
                fabricRef.current.backgroundColor = "#FFFFFF";
                setBgColor("#FFFFFF");
                fabricRef.current.renderAll();
                syncLayers(fabricRef.current);
              }
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <Button
            type="button"
            variant="highlight"
            size="sm"
            onClick={() => void handleContinueToCheckout()}
          >
            Continue <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="grid min-h-[600px] lg:grid-cols-12">
        {/* Left Sidebar */}
        <div className="border-b lg:border-b-0 lg:border-r border-[#E7E7E0] bg-white lg:col-span-3 flex flex-col">
          <div className="grid grid-cols-4 border-b border-[#E7E7E0] text-[11px] font-semibold">
            {(
              [
                ["add", "Elements"],
                ["templates", "Templates"],
                ["background", "Backdrop"],
                ["layers", "Layers"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLeftTab(key)}
                className={`py-2.5 text-center cursor-pointer ${
                  leftTab === key
                    ? "border-b-2 border-[#17251F] text-[#17251F]"
                    : "text-[#747A75]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-4 space-y-3 flex-1 overflow-y-auto">
            {leftTab === "add" && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start"
                  onClick={addText}
                >
                  <Type className="h-4 w-4 text-[#658B73]" /> Add Text Block
                </Button>
                <label className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-md border border-[#E7E7E0] bg-white px-4 text-sm font-medium text-[#17251F] hover:border-[#17251F]">
                  <ImagePlus className="h-4 w-4 text-[#658B73]" /> Upload Logo / Image
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml"
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                </label>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addShape("rect")}
                  >
                    <Square className="h-3.5 w-3.5" /> Rectangle
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addShape("circle")}
                  >
                    <Circle className="h-3.5 w-3.5" /> Circle
                  </Button>
                </div>
              </>
            )}

            {leftTab === "templates" && (
              <div className="space-y-2.5">
                {templates.length === 0 ? (
                  <p className="text-xs text-[#747A75]">
                    No preset templates for this product yet. Build freely on
                    the canvas.
                  </p>
                ) : (
                  templates.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => applyTemplate(t)}
                      className="w-full rounded-md border border-[#E7E7E0] p-3 text-left hover:border-[#17251F] cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#101B19]">
                        {t.name}
                      </div>
                      {t.description && (
                        <div className="mt-1 text-[11px] text-[#747A75]">
                          {t.description}
                        </div>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}

            {leftTab === "background" && (
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#747A75]">
                  <Palette className="h-4 w-4" /> Canvas Background
                </label>
                <div className="flex flex-wrap gap-2">
                  {["#FFFFFF", "#F7F6F2", "#17251F", "#101B19", "#658B73", "#C78952"].map(
                    (c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setBgColor(c);
                          if (fabricRef.current) {
                            fabricRef.current.backgroundColor = c;
                            fabricRef.current.renderAll();
                            scheduleAutosave();
                          }
                        }}
                        className="h-8 w-8 rounded border border-[#E7E7E0] cursor-pointer"
                        style={{ backgroundColor: c }}
                        aria-label={`Background ${c}`}
                      />
                    )
                  )}
                </div>
                <Input
                  type="color"
                  value={bgColor}
                  onChange={(e) => {
                    setBgColor(e.target.value);
                    if (fabricRef.current) {
                      fabricRef.current.backgroundColor = e.target.value;
                      fabricRef.current.renderAll();
                    }
                  }}
                />
              </div>
            )}

            {leftTab === "layers" && (
              <div className="space-y-1.5">
                {layers.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      const canvas = fabricRef.current;
                      const obj = canvas?.getObjects()[l.id];
                      if (canvas && obj) {
                        canvas.setActiveObject(obj);
                        canvas.renderAll();
                        syncSelected(canvas);
                      }
                    }}
                    className="flex w-full items-center justify-between rounded border border-[#E7E7E0] px-2.5 py-2 text-left text-xs hover:bg-[#F7F6F2] cursor-pointer"
                  >
                    <span className="truncate font-medium text-[#17251F]">
                      {l.label}
                    </span>
                    <span className="text-[10px] uppercase text-[#747A75]">
                      {l.type}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center Canvas Area */}
        <div className="relative flex flex-col items-center justify-center bg-[#E7E7E0]/45 p-6 lg:col-span-6 overflow-auto">
          <div className="mb-3 flex items-center gap-2 text-xs">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(1))))}
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="min-w-12 text-center font-mono font-semibold">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(1))))}
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant={showGrid ? "primary" : "outline"}
              size="sm"
              onClick={() => setShowGrid((g) => !g)}
            >
              <Grid className="h-3.5 w-3.5" /> Guides
            </Button>
          </div>

          <div
            className="relative shadow-lg border border-[#17251F]/20 bg-white"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: "center center",
            }}
          >
            <canvas ref={canvasElRef} />
            {showGrid && (
              <div
                className="pointer-events-none absolute inset-0 border-2 border-dashed border-[#658B73]/70"
                style={{
                  top: safePx,
                  left: safePx,
                  right: safePx,
                  bottom: safePx,
                }}
              />
            )}
          </div>

          <div className="mt-3 flex items-center gap-4 text-[11px] text-[#747A75]">
            <span>Solid Outer Edge: Trim Line ({widthMm}×{heightMm}mm)</span>
            <span className="text-[#658B73]">
              Dashed Inner Box: Safe Zone (-{product.safe_margin_mm}mm)
            </span>
          </div>
        </div>

        {/* Right Sidebar: Selected Properties */}
        <div className="border-t lg:border-t-0 lg:border-l border-[#E7E7E0] bg-white p-4 lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E7E7E0] pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#747A75]">
              Properties
            </span>
            <Layers className="h-4 w-4 text-[#658B73]" />
          </div>

          {!selectedProps ? (
            <p className="text-xs text-[#747A75]">
              Select any element on the canvas to adjust position, typography,
              colors, or layer order.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[#747A75]">X (px)</label>
                  <Input
                    type="number"
                    value={selectedProps.left}
                    onChange={(e) =>
                      updateActiveProp({ left: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label className="text-[#747A75]">Y (px)</label>
                  <Input
                    type="number"
                    value={selectedProps.top}
                    onChange={(e) =>
                      updateActiveProp({ top: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="text-[#747A75]">Rotation (deg)</label>
                <Input
                  type="number"
                  value={selectedProps.angle}
                  onChange={(e) =>
                    updateActiveProp({ angle: Number(e.target.value) })
                  }
                />
              </div>

              {selectedProps.text !== undefined && (
                <>
                  <div>
                    <label className="text-[#747A75]">Font Family</label>
                    <Select
                      value={selectedProps.fontFamily || "Inter"}
                      onChange={(e) =>
                        updateActiveProp({ fontFamily: e.target.value })
                      }
                    >
                      <option value="Space Grotesk">Space Grotesk</option>
                      <option value="Inter">Inter</option>
                      <option value="Arial">Arial</option>
                      <option value="Georgia">Georgia</option>
                      <option value="Courier New">Courier New</option>
                    </Select>
                  </div>
                  <div>
                    <label className="text-[#747A75]">Font Size (8–200px)</label>
                    <Input
                      type="number"
                      min={8}
                      max={200}
                      value={selectedProps.fontSize || 24}
                      onChange={(e) =>
                        updateActiveProp({ fontSize: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => updateActiveProp({ textAlign: "left" })}
                    >
                      <AlignLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => updateActiveProp({ textAlign: "center" })}
                    >
                      <AlignCenter className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => updateActiveProp({ textAlign: "right" })}
                    >
                      <AlignRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </>
              )}

              <div>
                <label className="text-[#747A75]">Color</label>
                <Input
                  type="color"
                  value={selectedProps.fill || "#17251F"}
                  onChange={(e) => updateActiveProp({ fill: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const c = fabricRef.current;
                    const a = c?.getActiveObject();
                    if (c && a) {
                      c.bringObjectForward(a);
                      c.renderAll();
                      syncLayers(c);
                    }
                  }}
                >
                  <ArrowUp className="h-3.5 w-3.5" /> Forward
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const c = fabricRef.current;
                    const a = c?.getActiveObject();
                    if (c && a) {
                      c.sendObjectBackwards(a);
                      c.renderAll();
                      syncLayers(c);
                    }
                  }}
                >
                  <ArrowDown className="h-3.5 w-3.5" /> Backward
                </Button>
              </div>

              <Button
                type="button"
                variant="danger"
                size="sm"
                className="w-full"
                onClick={deleteSelected}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Element
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Proof Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-w-2xl w-full rounded-lg bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#101B19]">
                Real-Time Proof Preview
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreviewOpen(false)}
              >
                Close
              </Button>
            </div>
            <div className="flex justify-center rounded border border-[#E7E7E0] bg-[#F7F6F2] p-4">
              <img
                src={previewUrl}
                alt="Proof preview"
                className="max-h-96 object-contain border border-[#17251F]/20"
              />
            </div>
            <p className="text-xs text-[#747A75]">
              Physical output dimensions: {widthMm} × {heightMm} mm (+
              {product.bleed_mm}mm bleed on all sides) at {product.print_dpi} DPI.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
