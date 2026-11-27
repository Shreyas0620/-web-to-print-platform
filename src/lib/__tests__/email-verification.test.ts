import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";

const mockReplace = vi.fn();
const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockExchangeCode = vi.fn();
const mockSignOut = vi.fn();

let currentSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    refresh: mockRefresh,
  }),
  useSearchParams: () => currentSearchParams,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      exchangeCodeForSession: mockExchangeCode,
      verifyOtp: vi.fn(async () => ({ error: new Error("Invalid token") })),
      signOut: mockSignOut,
    },
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      resend: vi.fn(async () => ({ error: null })),
      signInWithPassword: vi.fn(async () => ({ data: {}, error: null })),
    },
  }),
}));

describe("Email Verification Callback Route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("verifies code, signs out for manual login, and redirects to /verify-email?status=success", async () => {
    mockExchangeCode.mockResolvedValue({ error: null });
    mockSignOut.mockResolvedValue({ error: null });

    const { GET } = await import("@/app/auth/callback/route");
    const req = new Request(
      "http://localhost:3000/auth/callback?code=valid-code&flow=email_verification&next=%2Fcheckout"
    );
    const res = await GET(req);

    expect(mockExchangeCode).toHaveBeenCalledWith("valid-code");
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/verify-email?status=success&next=%2Fcheckout"
    );
  }, 15000);

  it("redirects to /verify-email?status=error when code is invalid or expired", async () => {
    mockExchangeCode.mockResolvedValue({
      error: new Error("Email link is invalid or has expired"),
    });

    const { GET } = await import("@/app/auth/callback/route");
    const req = new Request(
      "http://localhost:3000/auth/callback?code=expired-code&flow=email_verification"
    );
    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain(
      "/verify-email?status=error&reason="
    );
  });
});

describe("VerifyEmailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("displays success screen and redirects to /login?verified=1 after 3 seconds", async () => {
    currentSearchParams = new URLSearchParams("status=success&next=%2Fcheckout");
    const VerifyEmailPage = (await import("@/app/verify-email/page")).default;

    render(React.createElement(VerifyEmailPage));

    expect(
      screen.getByText("Email Verified Successfully!")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Proceed to Login/i })
    ).toHaveAttribute("href", "/login?verified=1&redirect=%2Fcheckout");

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(mockReplace).toHaveBeenCalledWith(
      "/login?verified=1&redirect=%2Fcheckout"
    );
  });

  it("displays error and resend form when verification fails", async () => {
    currentSearchParams = new URLSearchParams(
      "status=error&reason=Token%20expired"
    );
    const VerifyEmailPage = (await import("@/app/verify-email/page")).default;

    render(React.createElement(VerifyEmailPage));

    expect(screen.getByText("Email Verification Failed")).toBeInTheDocument();
    expect(screen.getByText("Token expired")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Resend Verification Email/i })
    ).toBeInTheDocument();
  });
});

describe("LoginPage verified notification", () => {
  it("displays verification success alert when verified=1 is present", async () => {
    currentSearchParams = new URLSearchParams("verified=1");
    const LoginPage = (await import("@/app/login/page")).default;

    render(React.createElement(LoginPage));

    expect(
      screen.getByText(
        "Email verified successfully! Your account is ready. Please proceed with login."
      )
    ).toBeInTheDocument();
  });
});
