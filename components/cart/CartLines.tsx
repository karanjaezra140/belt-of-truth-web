"use client";

import { HiMinus, HiOutlineTrash, HiPlus } from "react-icons/hi";
import { Photo } from "@/components/ui/Photo";
import { cartKey, setQuantity, type CartItem } from "@/lib/cart";
import { formatKes } from "@/lib/utils";

export function CartLines({ items }: { items: CartItem[] }) {
  return (
    <ul className="divide-y divide-gray-200">
      {items.map((item) => (
        <li key={cartKey(item)} className="flex gap-4 py-4">
          <Photo
            src={item.image}
            alt=""
            emoji={item.kind === "book" ? "📘" : "🛍️"}
            sizes="72px"
            className="notch-sm h-[72px] w-[72px] shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-navy-950">{item.title}</p>
            <p className="text-sm text-gray-600">
              {item.kind === "book"
                ? "Digital copy, sent to your email"
                : [item.size, item.colour].filter(Boolean).join(", ")}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              {item.kind === "product" ? (
                <div className="flex items-center rounded-full border border-gray-300">
                  <button
                    type="button"
                    aria-label={`One less ${item.title}`}
                    onClick={() => setQuantity(item, item.quantity - 1)}
                    className="p-2 hover:text-navy-800"
                  >
                    <HiMinus />
                  </button>
                  <span className="min-w-6 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    aria-label={`One more ${item.title}`}
                    onClick={() => setQuantity(item, item.quantity + 1)}
                    className="p-2 hover:text-navy-800"
                  >
                    <HiPlus />
                  </button>
                </div>
              ) : (
                <span />
              )}
              <span className="ml-auto font-bold text-navy-800">
                {formatKes(item.priceKes * item.quantity)}
              </span>
              <button
                type="button"
                aria-label={`Remove ${item.title}`}
                onClick={() => setQuantity(item, 0)}
                className="p-2 text-lg text-gray-500 hover:text-red-700"
              >
                <HiOutlineTrash />
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
