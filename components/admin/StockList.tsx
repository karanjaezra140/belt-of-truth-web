"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorText, formatKes } from "@/lib/utils";

type Item = { id: string; title: string; priceKes: number; inStock: boolean };

export function StockList({ items }: { items: Item[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function toggle(item: Item) {
    setBusy(item.id);
    setError("");
    try {
      await api("/api/admin/products", {
        method: "PATCH",
        json: { id: item.id, inStock: !item.inStock },
      });
      router.refresh();
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      {error && <p role="alert" className="mb-3 font-semibold text-red-700">{error}</p>}
      <ul className="divide-y divide-gray-200">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-4 py-3">
            <span className="min-w-40 flex-1 font-semibold text-navy-950">{item.title}</span>
            <span className="tabular-nums">{formatKes(item.priceKes)}</span>
            <span className={item.inStock ? "font-semibold text-green-800" : "font-semibold text-red-700"}>
              {item.inStock ? "In stock" : "Sold out"}
            </span>
            <button
              type="button"
              disabled={busy !== ""}
              onClick={() => void toggle(item)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 font-semibold text-navy-800 hover:border-navy-800 disabled:opacity-50"
            >
              {item.inStock ? "Mark sold out" : "Mark in stock"}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
