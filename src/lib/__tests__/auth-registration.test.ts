import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockSignUp = vi.fn();
const mockResend = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signUp: mockSignUp,
      resend: mockResend,
    },
  }),
}));

describe("Registration Suite (REG-01 to REG-15)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("REG-01 / REG-12: registers with valid credentials when email confirmation is enabled", async () => {
    mockSignUp.mockResolvedValue({
      data: { user: { id: "u1", identities: [{ id: "i1" }] }, session: null },
      error: null,
    });
    const RegisterPage = (await import("@/app/register/page")).default;
    render(React.createElement(RegisterPage));

    fireEvent.change(screen.getByLabelText("Full Name"), {
      target: { value: "Jordan Patel" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "jordan@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password \(min 8/i), {
      target: { value: "SecurePass1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "SecurePass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(
        screen.getByText(/Account created successfully! Please check your email/i)
      ).toBeInTheDocument();
    });
  });

  it("REG-02: displays duplicate account error when email already exists or identities is empty", async () => {
    mockSignUp.mockResolvedValue({
      data: { user: { id: "u1", identities: [] }, session: null },
      error: null,
    });
    const RegisterPage = (await import("@/app/register/page")).default;
    render(React.createElement(RegisterPage));

    fireEvent.change(screen.getByLabelText("Full Name"), {
      target: { value: "Jordan Patel" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "existing@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password \(min 8/i), {
      target: { value: "SecurePass1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "SecurePass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(
        screen.getByText(/An account with this email already exists/i)
      ).toBeInTheDocument();
    });
  });

  it("REG-03 / REG-04 / REG-05 / REG-06 / REG-07 / REG-08: validates empty, whitespace, invalid email, short/weak password, and mismatch", async () => {
    const RegisterPage = (await import("@/app/register/page")).default;
    render(React.createElement(RegisterPage));

    // REG-03: Empty form
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Full name is required/i);

    // REG-08: Whitespace-only full name
    fireEvent.change(screen.getByLabelText("Full Name"), {
      target: { value: "     " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Full name is required/i);

    // REG-04: Invalid email
    fireEvent.change(screen.getByLabelText("Full Name"), {
      target: { value: "Jordan Patel" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "not-an-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/valid email/i);

    // REG-07: Password below min length
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "jordan@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password \(min 8/i), {
      target: { value: "abc1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 8 characters/i);

    // REG-05: Weak password (letters only, no number)
    fireEvent.change(screen.getByLabelText(/Password \(min 8/i), {
      target: { value: "passwordonly" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/at least one letter and one number/i);

    // REG-06: Mismatched confirm password
    fireEvent.change(screen.getByLabelText(/Password \(min 8/i), {
      target: { value: "SecurePass1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "DifferentPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Passwords do not match/i);
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it("REG-09: prevents duplicate signUp calls on rapid double-click", async () => {
    let resolveSignUp!: (v: unknown) => void;
    mockSignUp.mockReturnValue(
      new Promise((r) => {
        resolveSignUp = r;
      })
    );
    const RegisterPage = (await import("@/app/register/page")).default;
    render(React.createElement(RegisterPage));

    fireEvent.change(screen.getByLabelText("Full Name"), {
      target: { value: "Jordan Patel" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "jordan@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password \(min 8/i), {
      target: { value: "SecurePass1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "SecurePass1" },
    });

    const btn = screen.getByRole("button", { name: "Create Account" });
    fireEvent.click(btn);
    fireEvent.click(btn);

    expect(mockSignUp).toHaveBeenCalledTimes(1);
    resolveSignUp({
      data: { user: { id: "u1", identities: [{ id: "i1" }] }, session: null },
      error: null,
    });
  });

  it("REG-10 / REG-11: handles network errors and rate-limit errors gracefully", async () => {
    mockSignUp.mockRejectedValueOnce(new Error("Failed to fetch"));
    const RegisterPage = (await import("@/app/register/page")).default;
    render(React.createElement(RegisterPage));

    fireEvent.change(screen.getByLabelText("Full Name"), {
      target: { value: "Jordan Patel" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "jordan@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password \(min 8/i), {
      target: { value: "SecurePass1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "SecurePass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Network connection error/i);
    });

    mockSignUp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: "Email rate limit exceeded (429)" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Too many authentication attempts/i);
    });
  });

  it("REG-13: redirects immediately when email confirmation is disabled (session returned)", async () => {
    mockSignUp.mockResolvedValue({
      data: {
        user: { id: "u2", identities: [{ id: "i2" }] },
        session: { access_token: "tok" },
      },
      error: null,
    });
    const RegisterPage = (await import("@/app/register/page")).default;
    render(React.createElement(RegisterPage));

    fireEvent.change(screen.getByLabelText("Full Name"), {
      target: { value: "Jordan Patel" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "jordan2@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password \(min 8/i), {
      target: { value: "SecurePass1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "SecurePass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("toggles password visibility on register inputs", async () => {
    const RegisterPage = (await import("@/app/register/page")).default;
    render(React.createElement(RegisterPage));

    const pwInput = screen.getByLabelText(/Password \(min 8/i);
    expect(pwInput).toHaveAttribute("type", "password");

    fireEvent.click(screen.getByLabelText("Show password"));
    expect(pwInput).toHaveAttribute("type", "text");
  });
});
