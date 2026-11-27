import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { PaymentStatusBadge } from "@/components/ui/payment-status-badge";
import {
  confirmOrderPayment,
  markOrderPaymentFailed,
} from "@/lib/payments/confirm";

const mockPayments: Record<string, { id: string; order_id: string; status: string; provider_session_id: string }> = {};
const mockOrders: Record<string, { id: string; order_number: string; status: string; payment_status: string; customer_id: string; billing_details: Record<string, string> }> = {};
let paymentUpdateCalls = 0;

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      if (table === "payments") {
        return {
          select: () => ({
            eq: (_col: string, val: string) => ({
              maybeSingle: async () => ({
                data:
                  mockPayments[val] ??
                  Object.values(mockPayments).find(
                    (p) => p.provider_session_id === val
                  ) ??
                  null,
                error: null,
              }),
            }),
          }),
          update: (patch: Record<string, unknown>) => ({
            eq: async (_col: string, val: string) => {
              paymentUpdateCalls += 1;
              if (mockPayments[val]) {
                Object.assign(mockPayments[val], patch);
              }
              return { error: null };
            },
          }),
        };
      }
      if (table === "orders") {
        return {
          select: () => ({
            eq: (_col: string, val: string) => ({
              single: async () => ({ data: mockOrders[val] ?? null, error: null }),
            }),
          }),
          update: (patch: Record<string, unknown>) => ({
            eq: (_col: string, val: string) => {
              if (mockOrders[val]) {
                Object.assign(mockOrders[val], patch);
              }
              return {
                error: null,
                select: () => ({
                  single: async () => ({
                    data: mockOrders[val] ?? null,
                    error: null,
                  }),
                }),
              };
            },
          }),
        };
      }
      return {
        insert: async () => ({ error: null }),
      };
    },
  }),
}));

vi.mock("@/lib/auth/session", () => ({
  logAuditEvent: vi.fn(async () => {}),
}));

vi.mock("@/lib/email/resend", () => ({
  sendTransactionalEmail: vi.fn(async () => ({ sent: true })),
}));

describe("Payment Confirmation & Idempotency", () => {
  beforeEach(() => {
    paymentUpdateCalls = 0;
    mockOrders["ord-1"] = {
      id: "ord-1",
      order_number: "DH-1001",
      status: "ORDER",
      payment_status: "pending",
      customer_id: "cust-1",
      billing_details: { email: "test@example.com", fullName: "Test User" },
    };
    mockPayments["ord-1"] = {
      id: "pay-1",
      order_id: "ord-1",
      status: "pending",
      provider_session_id: "cs_test_123",
    };
  });

  it("marks order and payment as paid and advances status to PROOF", async () => {
    const res = await confirmOrderPayment({
      orderId: "ord-1",
      sessionId: "cs_test_123",
      paymentIntentId: "pi_123",
      provider: "stripe",
    });

    expect(res.confirmed).toBe(true);
    expect(res.alreadyPaid).toBe(false);
    expect(mockOrders["ord-1"].payment_status).toBe("paid");
    expect(mockOrders["ord-1"].status).toBe("PROOF");
    expect(mockPayments["ord-1"].status).toBe("paid");
  });

  it("handles duplicate webhook events idempotently without re-updating", async () => {
    await confirmOrderPayment({
      orderId: "ord-1",
      sessionId: "cs_test_123",
      provider: "stripe",
    });
    const firstUpdates = paymentUpdateCalls;

    const second = await confirmOrderPayment({
      orderId: "ord-1",
      sessionId: "cs_test_123",
      provider: "stripe",
    });

    expect(second.alreadyPaid).toBe(true);
    expect(paymentUpdateCalls).toBe(firstUpdates);
  });

  it("marks pending payment as failed and never downgrades an already-paid order", async () => {
    const failRes = await markOrderPaymentFailed({
      orderId: "ord-1",
      reason: "card_declined",
    });
    expect(failRes.updated).toBe(true);
    expect(mockOrders["ord-1"].payment_status).toBe("failed");

    // Now confirm paid and ensure a subsequent failed event does not overwrite paid
    mockPayments["ord-1"].status = "paid";
    mockOrders["ord-1"].payment_status = "paid";
    const afterPaid = await markOrderPaymentFailed({ orderId: "ord-1" });
    expect(afterPaid.updated).toBe(false);
    expect(mockOrders["ord-1"].payment_status).toBe("paid");
  });
});

describe("PaymentStatusBadge", () => {
  it("renders PAID, PENDING, FAILED, and REFUNDED labels clearly", () => {
    const { rerender } = render(
      React.createElement(PaymentStatusBadge, { status: "paid" })
    );
    expect(screen.getByText("PAID")).toBeInTheDocument();

    rerender(React.createElement(PaymentStatusBadge, { status: "pending" }));
    expect(screen.getByText("PENDING")).toBeInTheDocument();

    rerender(React.createElement(PaymentStatusBadge, { status: "failed" }));
    expect(screen.getByText("FAILED")).toBeInTheDocument();

    rerender(React.createElement(PaymentStatusBadge, { status: "refunded" }));
    expect(screen.getByText("REFUNDED")).toBeInTheDocument();
  });
});
