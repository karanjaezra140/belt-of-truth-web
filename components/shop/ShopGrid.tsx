"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HiMinus, HiPlus, HiX } from "react-icons/hi";
import { Button } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { addToCart, openCart } from "@/lib/cart";
import { cn, formatKes } from "@/lib/utils";

export type ShopItem = {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  priceKes: number;
  photos: string[];
  sizes: string[];
  colours: string[];
  inStock: boolean;
};

const SORTS = {
  featured: "Featured",
  low: "Price: low to high",
  high: "Price: high to low",
} as const;

const PER_PAGE = 12;

export function ShopGrid({ items }: { items: ShopItem[] }) {
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<keyof typeof SORTS>("featured");
  const [shown, setShown] = useState(PER_PAGE);
  const [selected, setSelected] = useState<ShopItem | null>(null);
  const categories = useMemo(() => ["All", ...new Set(items.map((item) => item.category))], [items]);

  const visible = useMemo(() => {
    const filtered =
      category === "All" ? [...items] : items.filter((item) => item.category === category);
    if (sort === "low") filtered.sort((a, b) => a.priceKes - b.priceKes);
    if (sort === "high") filtered.sort((a, b) => b.priceKes - a.priceKes);
    return filtered;
  }, [items, category, sort]);

  // Links such as /shop?item=navy-hoodie open that product directly.
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("item");
    const item = slug && items.find((i) => i.slug === slug);
    if (!item) return;
    const timer = setTimeout(() => setSelected(item));
    return () => clearTimeout(timer);
  }, [items]);

  return (
    <>
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === category}
              onClick={() => {
                setCategory(name);
                setShown(PER_PAGE);
              }}
              className={cn(
                "tab-shape px-5 py-2.5 text-sm font-bold transition-colors",
                name === category
                  ? "bg-navy-800 text-white"
                  : "bg-white text-gray-800 hover:bg-gold-500 hover:text-navy-950"
              )}
            >
              {name}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          Sort by
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as keyof typeof SORTS)}
            className="notch-sm border border-gray-300 bg-white px-3 py-2.5"
          >
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <ul className="grid grid-cols-2 gap-4 md:gap-7 lg:grid-cols-3 xl:grid-cols-4">
        {visible.slice(0, shown).map((item, i) => (
          <li
            key={item.id}
            data-reveal
            style={{ "--delay": `${(i % 4) * 80}ms` } as React.CSSProperties}
          >
            <button
              type="button"
              onClick={() => setSelected(item)}
              className="glow-card notch group flex h-full w-full flex-col bg-white text-left"
            >
              <span className="relative block aspect-square w-full overflow-hidden">
                <Photo
                  src={item.photos[0]}
                  alt={item.title}
                  emoji="🛍️"
                  sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, 50vw"
                  className="absolute inset-0"
                />
                {item.photos[1] && (
                  <Photo
                    src={item.photos[1]}
                    alt=""
                    sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, 50vw"
                    className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  />
                )}
                {!item.inStock && (
                  <span className="absolute left-0 top-4 bg-navy-950 px-3 py-1 text-sm font-bold text-white">
                    Sold out
                  </span>
                )}
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-gold-500 py-3 text-center text-sm font-bold uppercase tracking-wide text-navy-950 transition-transform duration-300 group-hover:translate-y-0 md:block"
                >
                  View
                </span>
              </span>
              <span className="flex flex-1 flex-col gap-1 p-4 md:p-5">
                <span className="text-sm text-gray-600">{item.category}</span>
                <span className="font-display text-lg font-bold leading-snug text-navy-950">
                  {item.title}
                </span>
                <span className="mt-auto pt-1 text-lg font-bold text-navy-800">
                  {formatKes(item.priceKes)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {shown < visible.length && (
        <div className="mt-10 text-center">
          <Button variant="outlineNavy" onClick={() => setShown((n) => n + PER_PAGE)}>
            Show more
          </Button>
        </div>
      )}

      {selected && (
        <ProductDialog key={selected.id} item={selected} onClose={() => setSelected(null)} />
      )}
    </>
  );
}

function ProductDialog({ item, onClose }: { item: ShopItem; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState(0);
  const [size, setSize] = useState(item.sizes.length === 1 ? item.sizes[0] : "");
  const [colour, setColour] = useState(item.colours.length === 1 ? item.colours[0] : "");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function add() {
    if (item.sizes.length && !size) return setError("Please choose a size.");
    if (item.colours.length && !colour) return setError("Please choose a colour.");
    addToCart({
      kind: "product",
      id: item.id,
      quantity,
      size: size || undefined,
      colour: colour || undefined,
      title: item.title,
      priceKes: item.priceKes,
      image: item.photos[0],
    });
    onClose();
    openCart();
  }

  return (
    <dialog
      ref={dialog}
      aria-label={item.title}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && onClose()}
      className="notch m-auto max-h-[92dvh] w-[min(960px,94vw)] overflow-y-auto bg-white p-0 shadow-2xl open:animate-pop"
    >
      <div className="grid md:grid-cols-2">
        <div>
          <Photo
            src={item.photos[photo]}
            alt={item.title}
            emoji="🛍️"
            sizes="(min-width: 768px) 480px, 94vw"
            className="aspect-square"
          />
          {item.photos.length > 1 && (
            <div className="flex gap-2 p-3">
              {item.photos.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  aria-label={`Photo ${i + 1}`}
                  onClick={() => setPhoto(i)}
                  className={cn("border-2", i === photo ? "border-gold-500" : "border-transparent")}
                >
                  <Photo src={src} alt="" sizes="64px" className="h-16 w-16" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="p-6 md:p-9">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-gray-600">{item.category}</p>
              <h2 className="font-display text-3xl font-bold text-navy-950">{item.title}</h2>
            </div>
            <button type="button" aria-label="Close" onClick={onClose}>
              <HiX className="text-2xl text-gray-600 hover:text-navy-800" />
            </button>
          </div>
          <p className="mt-3 text-2xl font-bold text-navy-800">{formatKes(item.priceKes)}</p>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-gray-700">{item.description}</p>

          <Choices label="Size" options={item.sizes} value={size} onChange={setSize} />
          <Choices label="Colour" options={item.colours} value={colour} onChange={setColour} />

          {item.inStock ? (
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <div className="flex items-center rounded-full border-2 border-gray-300">
                <button
                  type="button"
                  aria-label="One less"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3"
                >
                  <HiMinus />
                </button>
                <span className="min-w-8 text-center font-bold" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="One more"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="p-3"
                >
                  <HiPlus />
                </button>
              </div>
              <Button onClick={add}>Add to cart</Button>
            </div>
          ) : (
            <p className="mt-7 font-bold text-gray-700">This item is sold out.</p>
          )}
          {error && (
            <p role="alert" className="mt-4 font-semibold text-red-700">
              {error}
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}

function Choices({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  if (options.length === 0) return null;
  return (
    <div className="mt-6" role="group" aria-label={label}>
      <p className="mb-2 text-sm font-semibold text-gray-800">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className={cn(
              "notch-sm min-w-12 border-2 px-4 py-2 font-semibold transition-colors",
              option === value
                ? "border-navy-800 bg-navy-800 text-white"
                : "border-gray-300 hover:border-navy-800"
            )}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
