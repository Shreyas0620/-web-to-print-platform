import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AdminProfileView } from "@/components/admin/admin-profile-view";

const mockReplace = vi.fn();
const mockRefresh = vi.fn();
const mockSignOut = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signOut: mockSignOut,
    },
  }),
}));

describe("AdminProfileView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignOut.mockResolvedValue({ error: null });
  });

  it("displays authenticated admin details and handles missing optional fields", () => {
    render(
      React.createElement(AdminProfileView, {
        fullName: "Shreyash Pawar",
        email: "admin@digitalheroes.co.in",
        roles: ["customer", "admin"],
        isActive: true,
        createdAt: "2026-11-27T08:00:00.000Z",
        companyName: null,
        phone: null,
      })
    );

    expect(
      screen.getAllByText("Shreyash Pawar").length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("admin@digitalheroes.co.in").length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Administrator")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getAllByText("Not provided").length).toBe(2);
  });

  it("requires confirmation before signing out and redirecting to /login", async () => {
    render(
      React.createElement(AdminProfileView, {
        fullName: "Admin User",
        email: "admin@digitalheroes.co.in",
        roles: ["admin"],
        isActive: true,
        createdAt: null,
        companyName: "Digital Heroes",
        phone: "+91 9000000000",
      })
    );

    // Click Log Out -> opens confirmation dialog
    fireEvent.click(screen.getByRole("button", { name: /Log Out/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mockSignOut).not.toHaveBeenCalled();

    // Confirm Log Out -> calls signOut & redirects to /login
    fireEvent.click(screen.getByRole("button", { name: /Yes, Log Out/i }));

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith("/login");
      expect(mockRefresh).toHaveBeenCalledTimes(1);
    });
  });
});
