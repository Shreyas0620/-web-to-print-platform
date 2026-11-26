"use client";

import React, { useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export function ReorderButton({ orderId }: { orderId: string }) {
  const [loading, setLoading] = useState(false);

  const handleReorder = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/reorder`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Could not reorder this item.");
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      alert("Network error while creating reorder.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={loading}
      onClick={handleReorder}
    >
      <RotateCw className="h-3.5 w-3.5" />
      {loading ? "Recalculating..." : "Reorder"}
    </Button>
  );
}
