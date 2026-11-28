import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockSignIn = vi.fn();
const mockUpdateUser = vi.fn();
const mockResend = vi.fn();
const mockSelectRoles = vi.fn();

let currentParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useSearchParams: () => currentParams,
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signInWithPassword: mockSignIn,
      updateUser: mockUpdateUser,
      resend: mockResend,
    },
    from: () => ({
      select: () => ({
        eq: mockSelectRoles,
      }),
    }),
  }),
}));

describe("Login Suite (LOG-01 to LOG-13)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentParams = new URLSearchParams();
    mockUpdateUser.mockResolvedValue({ error: null });
    mockSelectRoles.mockResolvedValue({ data: [{ role: "customer" }] });
  });

  it("LOG-01: logs in valid customer and records first-session metadata", async () => {
    mockSignIn.mockResolvedValue({
      data: { user: { id: "u1", user_metadata: {} } },
      error: null,
    });
    const LoginPage = (await import("@/app/login/page")).default;
    render(React.createElement(LoginPage));

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "customer@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "SecurePass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(mockUpdateUser).toHaveBeenCalledWith({
        data: { login_count: 1, is_first_session: true },
      });
      expect(mockPush).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("LOG-02 / LOG-03 / LOG-06: displays clear error for invalid credentials", async () => {
    mockSignIn.mockResolvedValue({
      data: { user: null },
      error: { message: "Invalid login credentials" },
    });
    const LoginPage = (await import("@/app/login/page")).default;
    render(React.createElement(LoginPage));

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "wrong@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "WrongPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Invalid email or password."
      );
    });
  });

  it("LOG-04 / LOG-05: validates empty form and invalid email format", async () => {
    const LoginPage = (await import("@/app/login/page")).default;
    render(React.createElement(LoginPage));

    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Email address is required/i);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "bad-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/valid email/i);
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it("LOG-07: prevents duplicate signInWithPassword calls on rapid double-click", async () => {
    let resolveSignIn!: (v: unknown) => void;
    mockSignIn.mockReturnValue(
      new Promise((r) => {
        resolveSignIn = r;
      })
    );
    const LoginPage = (await import("@/app/login/page")).default;
    render(React.createElement(LoginPage));

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "customer@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "SecurePass1" },
    });

    const btn = screen.getByRole("button", { name: "Sign In" });
    fireEvent.click(btn);
    fireEvent.click(btn);

    expect(mockSignIn).toHaveBeenCalledTimes(1);
    resolveSignIn({
      data: { user: { id: "u1", user_metadata: { login_count: 1 } } },
      error: null,
    });
  });

  it("LOG-08: handles unverified email with Resend Verification Email option", async () => {
    mockSignIn.mockResolvedValue({
      data: { user: null },
      error: { message: "Email not confirmed" },
    });
    const LoginPage = (await import("@/app/login/page")).default;
    render(React.createElement(LoginPage));

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "unverified@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "SecurePass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /Please verify your email address/i
      );
      expect(
        screen.getByRole("button", { name: /Resend Verification Email/i })
      ).toBeInTheDocument();
    });
  });

  it("LOG-09: handles disconnected network gracefully", async () => {
    mockSignIn.mockRejectedValue(new Error("Failed to fetch"));
    const LoginPage = (await import("@/app/login/page")).default;
    render(React.createElement(LoginPage));

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "customer@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "SecurePass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /Network connection error/i
      );
    });
  });

  it("LOG-13: redirects back to /checkout after login when redirect=/checkout", async () => {
    currentParams = new URLSearchParams(
      "redirect=%2Fcheckout&reason=checkout_auth_required"
    );
    mockSignIn.mockResolvedValue({
      data: { user: { id: "u1", user_metadata: { login_count: 2 } } },
      error: null,
    });

    const LoginPage = (await import("@/app/login/page")).default;
    render(React.createElement(LoginPage));

    expect(
      screen.getByText(
        "Please sign in or create an account to continue with checkout."
      )
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "customer@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "SecurePass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(mockUpdateUser).toHaveBeenCalledWith({
        data: { login_count: 3, is_first_session: false },
      });
      expect(mockPush).toHaveBeenCalledWith("/checkout");
    });
  });
});
