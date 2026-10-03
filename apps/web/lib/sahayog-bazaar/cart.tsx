'use client';

/**
 * P3.9.5 — session cart for Sahayog Bazaar. Client-only, persisted to localStorage.
 * A cart is a flat list of catalogue items; the serving Kendra is resolved at
 * checkout from the buyer's pincode (single-Kendra fulfilment at launch).
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type CartItem = {
  productId: string;
  slug: string;
  title: string;
  pricePaise: number;
  unit: string;
  qty: number;
};

type CartState = {
  items: CartItem[];
  add: (item: Omit<CartItem, 'qty'>, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  count: number;
  subtotalPaise: number;
};

const STORAGE_KEY = 'sevashop_cart_v1';
const MAX_QTY = 100;

const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Load once on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {
      // ignore malformed storage
    }
    setHydrated(true);
  }, []);

  // Persist on change (after hydration so we don't clobber stored state).
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage full / unavailable — cart stays in memory
    }
  }, [items, hydrated]);

  const value = useMemo<CartState>(() => {
    const clampQty = (q: number) => Math.max(1, Math.min(MAX_QTY, Math.floor(q)));
    return {
      items,
      add: (item, qty = 1) =>
        setItems((prev) => {
          const existing = prev.find((i) => i.productId === item.productId);
          if (existing) {
            return prev.map((i) =>
              i.productId === item.productId ? { ...i, qty: clampQty(i.qty + qty) } : i,
            );
          }
          return [...prev, { ...item, qty: clampQty(qty) }];
        }),
      setQty: (productId, qty) =>
        setItems((prev) =>
          prev.map((i) => (i.productId === productId ? { ...i, qty: clampQty(qty) } : i)),
        ),
      remove: (productId) => setItems((prev) => prev.filter((i) => i.productId !== productId)),
      clear: () => setItems([]),
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotalPaise: items.reduce((n, i) => n + i.pricePaise * i.qty, 0),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
