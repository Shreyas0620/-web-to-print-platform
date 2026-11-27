import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ProofActionsPanel } from "@/components/dashboard/proof-actions";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

describe("ProofActionsPanel", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows 'Proof not available yet.' when no preview file or data URL exists", () => {
    render(
      React.createElement(ProofActionsPanel, {
        orderNumber: "DH-1001",
        proof: {
          id: "p1",
          order_id: "o1",
          version_number: 1,
          status: "pending_review",
          preview_storage_path: null,
          preview_data_url: null,
          admin_notes: null,
          created_at: new Date().toISOString(),
        },
      })
    );

    expect(screen.getByText("Proof not available yet.")).toBeInTheDocument();
    expect(screen.getByText("DH-1001")).toBeInTheDocument();
  });

  it("renders image preview and supports zoom in/out controls", () => {
    render(
      React.createElement(ProofActionsPanel, {
        orderNumber: "DH-1002",
        proof: {
          id: "p2",
          order_id: "o2",
          version_number: 1,
          status: "pending_review",
          preview_storage_path: null,
          preview_data_url: "data:image/png;base64,iVBORw0KGgo=",
          admin_notes: null,
          created_at: new Date().toISOString(),
        },
      })
    );

    expect(screen.getByAltText("Proof v1")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Zoom in"));
    expect(screen.getByText("125%")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Zoom out"));
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  it("fetches signed URL for storage proof and renders PDF iframe", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        available: true,
        url: "https://example.supabase.co/storage/v1/object/sign/proofs/test.pdf",
        fileType: "pdf",
      }),
    }) as unknown as typeof fetch;

    render(
      React.createElement(ProofActionsPanel, {
        orderNumber: "DH-1003",
        proof: {
          id: "p3",
          order_id: "o3",
          version_number: 2,
          status: "pending_review",
          preview_storage_path: "user/DH-1003_v2.pdf",
          preview_data_url: null,
          admin_notes: "Updated layout",
          created_at: new Date().toISOString(),
        },
      })
    );

    await waitFor(() => {
      expect(screen.getByTitle("Proof v2 PDF")).toBeInTheDocument();
    });
  });

  it("displays an error message when loading the proof preview fails", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Failed to generate proof preview URL" }),
    }) as unknown as typeof fetch;

    render(
      React.createElement(ProofActionsPanel, {
        proof: {
          id: "p4",
          order_id: "o4",
          version_number: 1,
          status: "pending_review",
          preview_storage_path: "user/DH-1004_v1.png",
          preview_data_url: null,
          admin_notes: null,
          created_at: new Date().toISOString(),
        },
      })
    );

    await waitFor(() => {
      expect(
        screen.getByText("Failed to generate proof preview URL")
      ).toBeInTheDocument();
    });
  });

  it("defers loading historical proofs until user clicks Load Preview", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        available: true,
        url: "https://example.supabase.co/storage/v1/object/sign/proofs/v1.png",
        fileType: "image",
      }),
    });
    global.fetch = fetchSpy as unknown as typeof fetch;

    render(
      React.createElement(ProofActionsPanel, {
        defaultExpanded: false,
        proof: {
          id: "p5",
          order_id: "o5",
          version_number: 1,
          status: "superseded",
          preview_storage_path: "user/DH-1005_v1.png",
          preview_data_url: null,
          admin_notes: null,
          created_at: new Date().toISOString(),
        },
      })
    );

    expect(fetchSpy).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Load Proof v1 Preview"));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  });
});
