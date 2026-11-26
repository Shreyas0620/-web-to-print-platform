"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FileOutput, ArrowRight, PlusCircle } from "lucide-react";
import { Button, Select } from "@/components/ui/primitives";
import { PIPELINE_SEQUENCE } from "@/lib/orders/pipeline";

export function AdminOrderControls({
  orderId,
  currentStatus,
  proofApproved,
}: {
  orderId: string;
  currentStatus: string;
  proofApproved: boolean;
}) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState<string>(currentStatus);
  const [note, setNote] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const handleTransition = async () => {
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toStatus: nextStatus, note }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Transition rejected.");
        return;
      }
      setMsg(`Order moved to ${data.status}.`);
      router.refresh();
    } catch {
      setErr("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateProduction = async () => {
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch(
        `/api/admin/orders/${orderId}/generate-production`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Could not generate production files.");
        return;
      }
      setMsg(`Generated ${data.files?.length ?? 0} production files.`);
      router.refresh();
    } catch {
      setErr("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const handleIssueNewProof = async () => {
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/proofs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminNotes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Failed to issue proof.");
        return;
      }
      setMsg(`Issued Proof v${data.proof?.version_number}.`);
      setAdminNotes("");
      router.refresh();
    } catch {
      setErr("Network error.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={nextStatus}
          onChange={(e) => setNextStatus(e.target.value)}
          className="w-48"
        >
          {PIPELINE_SEQUENCE.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
          <option value="CANCELLED">CANCELLED</option>
        </Select>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Transition note..."
          className="h-10 flex-1 rounded-md border border-[#E7E7E0] px-3 text-sm"
        />
        <Button type="button" disabled={busy} onClick={handleTransition}>
          Advance Pipeline <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-[#E7E7E0] pt-4">
        <Button
          type="button"
          variant="secondary"
          disabled={busy || !proofApproved}
          onClick={handleGenerateProduction}
        >
          <FileOutput className="h-4 w-4" />
          {proofApproved
            ? "Generate 300 DPI PDF & PNG"
            : "Production Locked (Proof Unapproved)"}
        </Button>

        <div className="flex flex-1 items-center gap-2">
          <input
            type="text"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Revised proof note..."
            className="h-10 flex-1 rounded-md border border-[#E7E7E0] px-3 text-sm"
          />
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={handleIssueNewProof}
          >
            <PlusCircle className="h-4 w-4" /> Issue Revised Proof
          </Button>
        </div>
      </div>

      {msg && <p className="text-xs font-semibold text-[#658B73]">{msg}</p>}
      {err && <p className="text-xs font-semibold text-red-700">{err}</p>}
    </div>
  );
}
