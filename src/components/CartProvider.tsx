"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Grind, Temp } from "@/content/menu";
import { cartCount, cartTotal, lineKey, type CartLine } from "@/lib/order";

type CartState = {
  lines: CartLine[];
  count: number;
  total: number;
  open: boolean;
  setOpen: (open: boolean) => void;
  add: (id: string, options?: { temp?: Temp; grind?: Grind }) => void;
  setQty: (key: string, qty: number) => void;
  clear: () => void;
  /** Last added line, for the "added" toast. */
  lastAdded: { key: string; at: number } | null;
};

const CartContext = createContext<CartState | null>(null);
const KEY = "sela-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartState["lastAdded"]>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring the saved cart after hydration
      if (Array.isArray(saved)) setLines(saved.filter((l) => l && typeof l.id === "string" && l.qty > 0));
    } catch {
      /* a broken saved cart just starts empty */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, loaded]);

  const add = useCallback((id: string, options: { temp?: Temp; grind?: Grind } = {}) => {
    const key = lineKey(id, options.temp, options.grind);
    setLines((prev) => {
      const found = prev.find((l) => l.key === key);
      if (found) return prev.map((l) => (l.key === key ? { ...l, qty: Math.min(l.qty + 1, 50) } : l));
      return [...prev, { key, id, qty: 1, ...options }];
    });
    setLastAdded({ key, at: Date.now() });
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setLines((prev) => (qty <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, qty: Math.min(qty, 50) } : l))));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(
    () => ({ lines, count: cartCount(lines), total: cartTotal(lines), open, setOpen, add, setQty, clear, lastAdded }),
    [lines, open, add, setQty, clear, lastAdded],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
