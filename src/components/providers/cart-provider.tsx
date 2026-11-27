"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { ProductConfiguration } from "@/types/domain";

export interface CartDraftItem {
  productId: string;
  productSlug: string;
  productName: string;
  divisionName: string;
  configuration: ProductConfiguration;
  designId?: string | null;
  uploadedFileId?: string | null;
  variableDataJobId?: string | null;
  artworkTitle?: string;
  previewDataUrl?: string | null;
  estimatedTotal?: number;
}

interface CartContextValue {
  item: CartDraftItem | null;
  setItem: (item: CartDraftItem | null) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue>({
  item: null,
  setItem: () => {},
  clearCart: () => {},
});

const STORAGE_KEY = "dh_active_order_draft";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [item, setItemState] = useState<CartDraftItem | null>(null);

  useEffect(() => {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        setItemState(JSON.parse(raw) as CartDraftItem);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setItem = (next: CartDraftItem | null) => {
    setItemState(next);
    try {
      if (next) {
        const serialized = JSON.stringify(next);
        localStorage.setItem(STORAGE_KEY, serialized);
        sessionStorage.setItem(STORAGE_KEY, serialized);
      } else {
        localStorage.removeItem(STORAGE_KEY);
        sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  };

  const clearCart = () => setItem(null);

  return (
    <CartContext.Provider value={{ item, setItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
