"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { BasketItem } from "@/lib/types";

interface BasketCtx {
  items: BasketItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (item: BasketItem) => void;
  update: (competitionId: string, quantity: number) => void;
  remove: (competitionId: string) => void;
  clear: () => void;
}

const Ctx = createContext<BasketCtx | null>(null);
const KEY = "apex_basket_v1";

export function BasketProvider({ children, signedIn }: { children: React.ReactNode; signedIn: boolean }) {
  const [items, setItems] = useState<BasketItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* storage unavailable */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
    // For signed-in users, save the basket server-side so abandoned-basket
    // reminders can be sent (only if they gave marketing consent — checked server-side).
    if (signedIn) {
      const t = setTimeout(() => {
        fetch("/api/basket", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: items.map((i) => ({ competitionId: i.competitionId, title: i.title, quantity: i.quantity })) }),
        }).catch(() => {});
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [items, ready, signedIn]);

  const add = useCallback((item: BasketItem) => {
    setItems((prev) => {
      const existing = prev.find((p) => p.competitionId === item.competitionId);
      if (existing) return prev.map((p) => (p.competitionId === item.competitionId ? { ...item } : p));
      return [...prev, item];
    });
  }, []);
  const update = useCallback((id: string, quantity: number) => {
    setItems((prev) => prev.map((p) => (p.competitionId === id ? { ...p, quantity: Math.max(1, quantity) } : p)));
  }, []);
  const remove = useCallback((id: string) => setItems((prev) => prev.filter((p) => p.competitionId !== id)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({
      items,
      ready,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.quantity * i.unitPrice, 0),
      add,
      update,
      remove,
      clear,
    }),
    [items, ready, add, update, remove, clear],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBasket() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBasket must be used inside BasketProvider");
  return ctx;
}
