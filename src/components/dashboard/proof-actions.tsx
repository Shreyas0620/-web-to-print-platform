"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  MessageSquareWarning,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button, Badge, Card } from "@/components/ui/primitives";

interface ProofRecord {
  id: string;
  order_id: string;
  version_number: number;
  status: string;
  preview_storage_path?: string | null;
  preview_data_url: string | null;
  admin_notes: string | null;
  created_at: string;
}

export function ProofActionsPanel({
  proof,
  orderNumber,
  defaultExpanded = true,
}: {
  proof: ProofRecord;
  orderNumber?: string;
  defaultExpanded?: boolean;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [zoom, setZoom] = useState(1);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [previewUrl, setPreviewUrl] = useState<string | null>(
    proof.preview_data_url
  );
  const [fileType, setFileType] = useState<"image" | "pdf" | null>(
    proof.preview_data_url
      ? proof.preview_data_url.startsWith("data:application/pdf")
        ? "pdf"
        : "image"
      : null
  );
  const [loadingPreview, setLoadingPreview] = useState<boolean>(
    Boolean(proof.preview_storage_path && !proof.preview_data_url)
  );
  const [previewError, setPreviewError] = useState<string>("");

  useEffect(() => {
    if (!expanded) {
      return;
    }

    if (!proof.preview_storage_path && !proof.preview_data_url) {
      setLoadingPreview(false);
      setPreviewUrl(null);
      setFileType(null);
      return;
    }

    if (proof.preview_data_url && !proof.preview_storage_path) {
      setLoadingPreview(false);
      return;
    }

    const controller = new AbortController();
    setLoadingPreview(true);
    setPreviewError("");

    fetch(`/api/orders/${proof.order_id}/proofs/${proof.id}/preview`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load proof file.");
        }
        if (data.available && data.url) {
          setPreviewUrl(data.url);
          setFileType(data.fileType === "pdf" ? "pdf" : "image");
        } else {
          setPreviewUrl(null);
          setFileType(null);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setPreviewError(
          err instanceof Error ? err.message : "Unable to load proof preview."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingPreview(false);
      });

    return () => {
      controller.abort();
    };
  }, [
    expanded,
    proof.id,
    proof.order_id,
    proof.preview_storage_path,
    proof.preview_data_url,
  ]);

  const submitDecision = async (
    decision: "approved" | "revision_requested"
  ) => {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(
        `/api/orders/${proof.order_id}/proofs/${proof.id}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, comment }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit decision.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E7E0] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {orderNumber && (
            <span className="font-mono text-xs font-semibold text-[#747A75]">
              {orderNumber}
            </span>
          )}
          <span className="font-display text-base font-bold text-[#101B19]">
            Proof Version v{proof.version_number}
          </span>
          <Badge
            tone={
              proof.status === "approved"
                ? "sage"
                : proof.status === "revision_requested"
                ? "copper"
                : "neutral"
            }
          >
            {proof.status.replace("_", " ")}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="min-w-12 text-center text-xs font-mono">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          {previewUrl && fileType === "pdf" && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E7E7E0] bg-white px-2.5 text-xs font-medium text-[#17251F] hover:border-[#17251F]"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open PDF
            </a>
          )}
        </div>
      </div>

      {/* Main Artwork / PDF Preview Container */}
      {!expanded ? (
        <div className="flex items-center justify-between rounded-md border border-dashed border-[#E7E7E0] bg-[#F7F6F2] p-4 text-xs text-[#747A75]">
          <span>
            Historical proof version (v{proof.version_number}) deferred to save
            bandwidth.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setExpanded(true)}
          >
            Load Proof v{proof.version_number} Preview
          </Button>
        </div>
      ) : (
      <div className="relative min-h-[280px] overflow-auto rounded-md border border-[#E7E7E0] bg-[#F7F6F2] p-4 flex items-center justify-center">
        {loadingPreview ? (
          <div className="flex flex-col items-center gap-2 py-12 text-xs text-[#747A75]">
            <Loader2 className="h-6 w-6 animate-spin text-[#658B73]" />
            <span>Loading proof artwork...</span>
          </div>
        ) : previewError ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-xs text-red-700">
            <AlertCircle className="h-6 w-6" />
            <span>{previewError}</span>
          </div>
        ) : !previewUrl ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center text-xs text-[#747A75]">
            <FileText className="h-6 w-6 text-[#747A75]/60" />
            <span className="font-medium text-[#17251F]">
              Proof not available yet.
            </span>
            <span>
              Our production team will upload Proof v{proof.version_number}{" "}
              shortly.
            </span>
          </div>
        ) : fileType === "pdf" ? (
          <div
            className="w-full overflow-hidden rounded border border-[#E7E7E0] bg-white"
            style={{ height: `${Math.round(440 * zoom)}px` }}
          >
            <iframe
              src={previewUrl}
              title={`Proof v${proof.version_number} PDF`}
              className="h-full w-full"
            />
          </div>
        ) : (
          <div className="flex items-center justify-center overflow-auto w-full">
            <img
              src={previewUrl}
              alt={`Proof v${proof.version_number}`}
              onError={() =>
                setPreviewError("Could not render proof image file.")
              }
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "center center",
              }}
              className="max-h-[460px] w-auto max-w-full object-contain transition-transform duration-150 shadow-sm bg-white"
            />
          </div>
        )}
      </div>
      )}

      {proof.admin_notes && (
        <p className="rounded bg-[#F7F6F2] px-3 py-2 text-xs text-[#17251F]">
          <strong>Production Note:</strong> {proof.admin_notes}
        </p>
      )}

      {proof.status === "pending_review" && (
        <div className="space-y-3 border-t border-[#E7E7E0] pt-4">
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Optional approval note, or required revision comments if requesting changes..."
            className="w-full rounded-md border border-[#E7E7E0] p-2.5 text-xs focus:border-[#17251F] focus:outline-none"
          />
          {error && <p className="text-xs text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={() => submitDecision("approved")}
            >
              <CheckCircle2 className="h-4 w-4" /> Approve Proof for Print
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => submitDecision("revision_requested")}
            >
              <MessageSquareWarning className="h-4 w-4 text-[#C78952]" />{" "}
              Request Changes
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
