import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { isCheckoutReady } from "@/lib/config";
import { LruCache } from "@/lib/dsa/lru";
import { isReference, settleOrder, type Order } from "@/lib/orders";
import { getReader, setReaderCookie } from "@/lib/reader";

// The waiting screen asks every 3 seconds. Paystack is asked at most once
// every 2.5 seconds per order, however many tabs are open.
const recent = new LruCache<Order>({ maxSize: 5000, ttlMs: 2500 });

export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get("reference");
  if (!isReference(reference)) return fail("Unknown order.", 404);
  if (!isCheckoutReady) return fail("Payments are not configured.", 503);

  let order = recent.get(reference);
  if (!order) {
    try {
      const settled = await settleOrder(reference);
      if (!settled) return fail("Unknown order.", 404);
      order = settled;
      recent.set(reference, order);
    } catch (error) {
      console.error("Could not check order:", reference, error);
      return fail("Still checking…", 503);
    }
  }

  const books = order.lines.filter((line) => line.kind === "book");
  const response = NextResponse.json(
    {
      status: order.status,
      kind: order.kind,
      totalKes: order.totalKes,
      emailSent: Boolean(order.buyerEmailedAt),
      hasProducts: order.lines.some((line) => line.kind === "product"),
      books: books.map((line) => ({ slug: line.slug, title: line.title })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );

  // Let the buyer start reading at once, without waiting for the email. Only
  // the browser that placed the order qualifies, and only for these titles:
  // typing someone else's email must never open that person's library.
  const placedHere = (await cookies()).get("bt_order")?.value === reference;
  if (order.status === "paid" && books.length > 0 && placedHere) {
    const reader = await getReader();
    const sameReader = reader?.email === order.email;
    if (!(sameReader && !reader?.books)) {
      const already = sameReader ? (reader?.books ?? []) : [];
      setReaderCookie(response, order.email, [
        ...new Set([...already, ...books.map((line) => line.id)]),
      ]);
    }
  }
  return response;
}
