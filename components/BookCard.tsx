"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { addToCart, openCart } from "@/lib/cart";
import { formatKes } from "@/lib/utils";

export type BookCardData = {
  id: string;
  title: string;
  description: string;
  priceKes: number;
  pages?: number;
  cover?: string;
  readable: boolean;
};

export function BookCard({ book }: { book: BookCardData }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);

  const add = () =>
    addToCart({
      kind: "book",
      id: book.id,
      quantity: 1,
      title: book.title,
      priceKes: book.priceKes,
      image: book.cover,
    });

  return (
    <article className="glow-card notch group grid bg-white sm:grid-cols-[220px_1fr]">
      <div className="flex items-center justify-center bg-gradient-to-br from-navy-800 to-navy-950 p-8 [perspective:900px]">
        <Photo
          src={book.cover}
          alt={`Cover of ${book.title}`}
          emoji="📘"
          sizes="180px"
          className="aspect-[5/7] w-40 rounded-r-md shadow-[10px_14px_30px_rgba(0,0,0,0.5)] transition-transform duration-500 [transform:rotateY(-14deg)] group-hover:[transform:rotateY(0deg)_scale(1.05)]"
          imageClassName="group-hover:scale-100"
        />
      </div>
      <div className="flex flex-col p-6 md:p-8">
        <h3 className="font-display text-2xl font-bold text-navy-950">{book.title}</h3>
        <p className="mt-1 text-sm text-gray-600">
          Digital book{book.pages ? `, ${book.pages} pages` : ""}
        </p>
        <p className={`mt-3 leading-relaxed text-gray-700 ${expanded ? "" : "line-clamp-4"}`}>
          {book.description}
        </p>
        {book.description?.length > 220 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="mt-1 w-fit font-semibold text-navy-800 underline"
          >
            {expanded ? "Show less" : "Read more"}
          </button>
        )}
        <p className="mt-5 font-display text-3xl font-bold text-navy-800">{formatKes(book.priceKes)}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {book.readable ? (
            <>
              <Button
                onClick={() => {
                  add();
                  router.push("/checkout");
                }}
              >
                Buy now
              </Button>
              <Button
                variant="outlineNavy"
                hideIcon
                onClick={() => {
                  add();
                  openCart();
                }}
              >
                Add to cart
              </Button>
            </>
          ) : (
            <p className="font-semibold text-gray-700">Coming soon</p>
          )}
        </div>
      </div>
    </article>
  );
}
