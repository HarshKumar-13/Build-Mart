'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { calculateLineTotals } from '@/lib/format';
import { CartItem } from '@/lib/types';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  addItem: (item: CartItem) => void;
  updateQuantity: (skuId: string, quantity: number) => void;
  removeItem: (skuId: string) => void;
  clearCart: () => void;
}

const CART_KEY = 'bm_cart_v1';
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) {
      window.localStorage.setItem(CART_KEY, JSON.stringify(items));
    }
  }, [items, hydrated]);

  const addItem = (incoming: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.skuId === incoming.skuId);
      if (existing) {
        const nextQty = Math.min(
          incoming.availableQty,
          existing.quantity + incoming.quantity,
        );
        return prev.map((i) =>
          i.skuId === incoming.skuId ? { ...i, quantity: nextQty } : i,
        );
      }
      return [...prev, incoming];
    });
  };

  const updateQuantity = (skuId: string, quantity: number) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.skuId !== skuId) return i;
        const clamped = Math.max(i.minOrderQty, Math.min(i.availableQty, quantity));
        return { ...i, quantity: clamped };
      }),
    );
  };

  const removeItem = (skuId: string) => {
    setItems((prev) => prev.filter((i) => i.skuId !== skuId));
  };

  const clearCart = () => setItems([]);

  const summary = useMemo(() => {
    let subtotalPaise = 0;
    let taxPaise = 0;
    for (const item of items) {
      const line = calculateLineTotals(
        item.unitPricePaise,
        item.quantity,
        item.gstRateBps,
      );
      subtotalPaise += line.subtotalPaise;
      taxPaise += line.taxPaise;
    }
    return {
      itemCount: items.length,
      subtotalPaise,
      taxPaise,
      totalPaise: subtotalPaise + taxPaise,
    };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...summary,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}