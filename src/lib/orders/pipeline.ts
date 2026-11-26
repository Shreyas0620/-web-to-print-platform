import type { OrderStatus, PaymentStatus, ProofStatus } from "@/types/domain";

export const PIPELINE_SEQUENCE: OrderStatus[] = [
  "QUOTE",
  "ORDER",
  "ARTWORK",
  "PROOF",
  "PRODUCTION",
  "COMPLETED",
];

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  QUOTE: ["ORDER", "CANCELLED"],
  ORDER: ["ARTWORK", "CANCELLED"],
  ARTWORK: ["PROOF", "CANCELLED"],
  PROOF: ["PRODUCTION", "ARTWORK", "CANCELLED"],
  PRODUCTION: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export interface TransitionCheckResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Validates order pipeline transitions and enforces the non-negotiable business rule:
 * Production cannot start until payment is 'paid' AND the active proof is 'approved'.
 */
export function validateOrderTransition(params: {
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  latestProofStatus: ProofStatus | null;
}): TransitionCheckResult {
  if (params.fromStatus === params.toStatus) {
    return { allowed: false, reason: `Order is already in ${params.toStatus} status.` };
  }

  const validNext = ALLOWED_TRANSITIONS[params.fromStatus] ?? [];
  if (!validNext.includes(params.toStatus)) {
    return {
      allowed: false,
      reason: `Invalid pipeline transition from ${params.fromStatus} to ${params.toStatus}.`,
    };
  }

  if (params.toStatus === "PRODUCTION") {
    if (params.paymentStatus !== "paid") {
      return {
        allowed: false,
        reason: "Order cannot enter PRODUCTION before payment is confirmed as paid.",
      };
    }
    if (params.latestProofStatus !== "approved") {
      return {
        allowed: false,
        reason: "Order cannot enter PRODUCTION until the customer explicitly approves the active proof.",
      };
    }
  }

  return { allowed: true };
}
