"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, MessageSquareWarning, ZoomIn, ZoomOut } from "lucide-react";
import { Button, Badge, Card } from "@/components/ui/primitives";

interface ProofRecord {
  id: string;
  order_id: string;
  version_number: number;
  status: string;
  preview_data_url: string | null;
  admin_notes: string | null;
  created_at: string;
}

export function ProofActionsPanel({ proof }: { proof: ProofRecord }) {
  const router = useRouter();
  const [zoom, setZoom] = useState(1);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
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
            onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="text-xs font-mono">{Math.round(zoom * 100)}%</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="overflow-auto rounded border border-[#E7E7E0] bg-[#F7F6F2] p-4 flex justify-center">
        {proof.preview_data_url ? (
          <img
            src={proof.preview_data_url}
            alt={`Proof v${proof.version_number}`}
            style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
            className="max-h-72 object-contain transition-transform"
          />
        ) : (
          <div className="py-12 text-xs text-[#747A75]">
            Proof v{proof.version_number} preview attached to order record.
          </div>
        )}
      </div>

      {proof.admin_notes && (
        <p className="text-xs text-[#747A75]">
          <strong>Production Note:</strong> {proof.admin_notes}
        </p>
      )}

      {proof.status === "pending_review" && (
        <div className="space-y-3 border-t border-[#E7E7E0] pt-4">
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Optional approval note or required revision comments..."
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
