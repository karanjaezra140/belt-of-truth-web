// Prices are always computed on the server from the catalogue. The browser
// only sends ids and quantities, so a tampered cart cannot change a price.

export type CartLine = {
  kind: "book" | "product";
  id: string;
  quantity: number;
  size?: string;
  colour?: string;
};

export type CatalogueItem = {
  kind: "book" | "product";
  id: string;
  slug: string;
  title: string;
  priceKes: number;
  available: boolean;
  sizes?: string[];
  colours?: string[];
};

export type PricedLine = CartLine & { slug: string; title: string; unitKes: number; lineKes: number };

export class CartError extends Error {}

export const MAX_QUANTITY = 20;

export function priceCart(
  lines: readonly CartLine[],
  catalogue: readonly CatalogueItem[],
  deliveryFeeKes: number
): { lines: PricedLine[]; subtotalKes: number; deliveryKes: number; totalKes: number } {
  if (lines.length === 0) throw new CartError("Your cart is empty.");

  const byKey = new Map(catalogue.map((item) => [`${item.kind}:${item.id}`, item]));
  const merged = new Map<string, PricedLine>();

  for (const line of lines) {
    const item = byKey.get(`${line.kind}:${line.id}`);
    if (!item) throw new CartError("An item in your cart is no longer sold. Please remove it.");
    if (!item.available) throw new CartError(`"${item.title}" is sold out. Please remove it.`);
    if (item.sizes?.length && !item.sizes.includes(line.size ?? "")) {
      throw new CartError(`Please choose a size for "${item.title}".`);
    }
    if (item.colours?.length && !item.colours.includes(line.colour ?? "")) {
      throw new CartError(`Please choose a colour for "${item.title}".`);
    }

    const size = item.sizes?.length ? line.size : undefined;
    const colour = item.colours?.length ? line.colour : undefined;
    const key = [item.kind, item.id, size, colour].join("|");
    const previous = merged.get(key)?.quantity ?? 0;
    // One digital copy per buyer is all anyone can use.
    const quantity =
      item.kind === "book" ? 1 : Math.min(MAX_QUANTITY, previous + Math.max(1, line.quantity));

    merged.set(key, {
      kind: item.kind,
      id: item.id,
      size,
      colour,
      quantity,
      slug: item.slug,
      title: item.title,
      unitKes: item.priceKes,
      lineKes: item.priceKes * quantity,
    });
  }

  const priced = [...merged.values()];
  const subtotalKes = priced.reduce((sum, line) => sum + line.lineKes, 0);
  const deliveryKes = priced.some((line) => line.kind === "product") ? deliveryFeeKes : 0;
  return { lines: priced, subtotalKes, deliveryKes, totalKes: subtotalKes + deliveryKes };
}
