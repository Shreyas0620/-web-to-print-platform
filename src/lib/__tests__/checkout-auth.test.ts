import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NextRequest } from "next/server";
import { CartProvider, useCart } from "@/components/providers/cart-provider";

vi.mock("@/lib/auth/session", () => ({
  getAuthenticatedSession: vi.fn(async () => null),
  logAuditEvent: vi.fn(async () => {}),
}));

function CartTester() {
  const { item, setItem } = useCart();
  return React.createElement(
    "div",
    null,
    React.createElement(
      "button",
      {
        type: "button",
        onClick: () =>
          setItem({
            productId: "prod-1",
            productSlug: "custom-die-cut-vinyl-stickers",
            productName: "Custom Die-Cut Vinyl Stickers",
            divisionName: "Labels & Stickers",
            configuration: {
              productId: "prod-1",
              widthMm: 80,
              heightMm: 80,
              unit: "mm",
              orientation: "portrait",
              materialCode: "white-vinyl",
              quantity: 100,
              finishingCodes: [],
            },
          }),
      },
      "Save Draft"
    ),
    React.createElement(
      "span",
      { "data-testid": "cart-qty" },
      item ? String(item.configuration.quantity) : "empty"
    )
  );
}

function createMemoryStorage(): Storage {
  let store: Record<string, string> = {};
  return {
    get length() {
      return Object.keys(store).length;
    },
    clear() {
      store = {};
    },
    getItem(key: string) {
      return key in store ? store[key] : null;
    },
    key(index: number) {
      return Object.keys(store)[index] ?? null;
    },
    removeItem(key: string) {
      delete store[key];
    },
    setItem(key: string, value: string) {
      store[key] = String(value);
    },
  };
}

describe("Checkout Authentication & Cart Persistence", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: createMemoryStorage(),
      configurable: true,
    });
    Object.defineProperty(globalThis, "sessionStorage", {
      value: createMemoryStorage(),
      configurable: true,
    });
  });

  it("blocks unauthenticated POST /api/checkout requests with 401", async () => {
    const { POST } = await import("@/app/api/checkout/route");
    const req = new NextRequest("http://localhost:3000/api/checkout", {
      method: "POST",
      body: JSON.stringify({}),
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  }, 15000);

  it("preserves configured cart items in localStorage across mounts/redirects", () => {
    const { unmount } = render(
      React.createElement(CartProvider, null, React.createElement(CartTester))
    );
    expect(screen.getByTestId("cart-qty")).toHaveTextContent("empty");

    fireEvent.click(screen.getByText("Save Draft"));
    expect(screen.getByTestId("cart-qty")).toHaveTextContent("100");

    // Simulate navigating away to /login and returning to /checkout
    unmount();
    render(
      React.createElement(CartProvider, null, React.createElement(CartTester))
    );
    expect(screen.getByTestId("cart-qty")).toHaveTextContent("100");
  });
});
