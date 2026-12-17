"use client";

import { useSyncExternalStore } from "react";
import type { CartLine } from "@/lib/pricing";

// The cart lives in the visitor's browser and survives a refresh. Titles,
// prices and pictures here are for display only: the server prices the order.

export type CartItem = CartLine & { title: string; priceKes: number; image?: string };

const KEY = "bt-cart-v1";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();
let items: CartItem[] | null = null;

const keyOf = (line: CartLine) => [line.kind, line.id, line.size, line.colour].join("|");

function read(): CartItem[] {
  if (items) return items;
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    items = Array.isArray(stored) ? stored : [];
  } catch {
    items = [];
  }
  return items;
}

function write(next: CartItem[]) {
  items = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private browsing: the cart still works until the tab is closed.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    items = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const useCart = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export function addToCart(item: CartItem) {
  const current = read();
  const key = keyOf(item);
  const existing = current.find((line) => keyOf(line) === key);
  if (!existing) return write([...current, item]);
  if (item.kind === "book") return; // one digital copy is enough
  setQuantity(existing, existing.quantity + item.quantity);
}

export function setQuantity(item: CartItem, quantity: number) {
  const key = keyOf(item);
  write(
    quantity < 1
      ? read().filter((line) => keyOf(line) !== key)
      : read().map((line) =>
          keyOf(line) === key ? { ...line, quantity: Math.min(20, quantity) } : line
        )
  );
}

export const clearCart = () => write([]);

export const cartTotal = (lines: CartItem[]) =>
  lines.reduce((sum, line) => sum + line.priceKes * line.quantity, 0);

export const cartCount = (lines: CartItem[]) =>
  lines.reduce((sum, line) => sum + line.quantity, 0);

export const cartKey = keyOf;

/** Opens the side cart from anywhere on the page. */
export const openCart = () => window.dispatchEvent(new Event("bt-open-cart"));
