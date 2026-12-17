"use client";

import { useEffect, useRef } from "react";
import { HiOutlineShoppingBag, HiX } from "react-icons/hi";
import { Button } from "@/components/ui/Button";
import { cartCount, cartTotal, useCart } from "@/lib/cart";
import { formatKes } from "@/lib/utils";
import { CartLines } from "./CartLines";

export function CartButton({ className }: { className?: string }) {
  const items = useCart();
  const count = cartCount(items);
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();

  useEffect(() => {
    const show = () => {
      if (!drawer.current?.open) drawer.current?.showModal();
    };
    window.addEventListener("bt-open-cart", show);
    return () => window.removeEventListener("bt-open-cart", show);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => drawer.current?.showModal()}
        aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
        title="Cart"
        className={className}
      >
        <HiOutlineShoppingBag />
        {count > 0 && (
          <span
            key={count}
            className="absolute right-0 top-0 flex h-5 min-w-5 animate-pop items-center justify-center rounded-full bg-gold-500 px-1 text-xs font-bold text-navy-950"
          >
            {count}
          </span>
        )}
      </button>
      <dialog
        ref={drawer}
        aria-label="Your cart"
        onClick={(event) => event.target === drawer.current && close()}
        className="m-0 ml-auto h-dvh max-h-none w-[min(440px,100vw)] max-w-none bg-white p-0 text-left normal-case shadow-2xl open:animate-rise"
      >
        <div className="flex h-full flex-col p-6">
          <div className="flex items-center justify-between border-b-2 border-navy-800 pb-4">
            <h2 className="font-display text-2xl font-bold text-navy-950">Your cart</h2>
            <button type="button" aria-label="Close cart" onClick={close}>
              <HiX className="text-2xl text-gray-600 hover:text-navy-800" />
            </button>
          </div>
          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
              <HiOutlineShoppingBag className="text-6xl text-navy-800/30" />
              <p className="text-gray-600">Your cart is empty.</p>
              <Button href="/resources" variant="navy" onClick={close}>
                Browse books
              </Button>
              <Button href="/shop" variant="outlineNavy" onClick={close}>
                Visit the shop
              </Button>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto">
                <CartLines items={items} />
              </div>
              <div className="border-t border-gray-200 pt-5">
                <p className="mb-4 flex justify-between text-lg font-bold text-navy-950">
                  <span>Subtotal</span>
                  <span>{formatKes(cartTotal(items))}</span>
                </p>
                <Button href="/checkout" onClick={close} className="w-full">
                  Checkout
                </Button>
                <button
                  type="button"
                  onClick={close}
                  className="mt-3 w-full py-2 text-sm font-semibold text-navy-800 hover:underline"
                >
                  Continue shopping
                </button>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
