import type { BookCardData } from "@/components/BookCard";
import type { ShopItem } from "@/components/shop/ShopGrid";
import { imageUrl } from "@/lib/sanity/image";
import { isReadable } from "@/lib/sanity/queries";
import type { SanityBook, SanityProduct } from "@/lib/sanity/types";

// Only these fields are sent to the browser. In particular, a book's file
// address never is.

export const toBookCard = (book: SanityBook): BookCardData => ({
  id: book._id,
  title: book.title,
  description: book.description ?? "",
  priceKes: book.priceKes,
  pages: book.ebookPageCount,
  cover: imageUrl(book.cover, 500, 700),
  readable: isReadable(book),
});

export const toShopItem = (product: SanityProduct): ShopItem => ({
  id: product._id,
  slug: product.slug,
  title: product.title,
  category: product.category,
  description: product.description ?? "",
  priceKes: product.priceKes,
  photos: (product.images ?? [])
    .map((image) => imageUrl(image, 900, 900))
    .filter((url): url is string => Boolean(url)),
  sizes: product.sizes ?? [],
  colours: product.colours ?? [],
  inStock: product.inStock,
});
