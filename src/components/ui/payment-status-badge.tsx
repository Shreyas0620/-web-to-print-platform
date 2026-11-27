import React from "react";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, { label: string; classes: string }> = {
  paid: {
    label: "PAID",
    classes: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  pending: {
    label: "PENDING",
    classes: "bg-[#C78952]/15 text-[#7a4b21] border-[#C78952]/30",
  },
  processing: {
    label: "PROCESSING",
    classes: "bg-[#C78952]/15 text-[#7a4b21] border-[#C78952]/30",
  },
  failed: {
    label: "FAILED",
    classes: "bg-red-50 text-red-800 border-red-200",
  },
  cancelled: {
    label: "CANCELLED",
    classes: "bg-red-50 text-red-800 border-red-200",
  },
  refunded: {
    label: "REFUNDED",
    classes: "bg-[#F7F6F2] text-[#747A75] border-[#E7E7E0]",
  },
};

export function PaymentStatusBadge({ status }: { status: string }) {
  const key = (status || "pending").toLowerCase();
  const cfg = STATUS_STYLES[key] ?? {
    label: key.toUpperCase(),
    classes: "bg-[#F7F6F2] text-[#747A75] border-[#E7E7E0]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded border px-2.5 py-0.5 text-xs font-semibold tracking-wide",
        cfg.classes
      )}
    >
      {cfg.label}
    </span>
  );
}
