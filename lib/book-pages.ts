import sharp from "sharp";
import { bookSecret, isBookEncryptionReady, isDemo } from "@/lib/config";
import { decryptBytes, encryptBytes, sha256 } from "@/lib/crypto";
import { LruCache } from "@/lib/dsa/lru";
import { SingleFlight } from "@/lib/dsa/single-flight";
import { getEbookPageCache } from "@/lib/sanity/queries";
import type { SanityBook } from "@/lib/sanity/types";
import { shared } from "@/lib/shared";
import { PRIVATE, requireStore } from "@/lib/store";

// Serving one page: memory -> encrypted storage -> decrypt -> stamp -> send.
// Both steps are cached in memory with hard size limits, so a popular book is
// decrypted once no matter how many people are reading it.

const MB = 1024 * 1024;
const sizeOf = (image: Buffer) => image.byteLength;
const plainPages = shared(
  "plain-pages",
  () => new LruCache<Buffer>({ maxSize: 64 * MB, ttlMs: 3_600_000, sizeOf })
);
const stampedPages = shared(
  "stamped-pages",
  () => new LruCache<Buffer>({ maxSize: 48 * MB, ttlMs: 600_000, sizeOf })
);
const flights = shared("page-flights", () => new SingleFlight<Buffer>());

type PageRecord = {
  _id: string;
  _type: "bookPage";
  book: { _type: "reference"; _ref: string };
  pageNumber: number;
  file: string;
};

const pageId = (bookId: string, page: number) =>
  `${PRIVATE}page.${sha256(bookId).slice(0, 24)}.${page}`;

const context = (bookId: string, page: number) => `${bookId}:${page}`;

export async function saveBookPage(bookId: string, page: number, image: Buffer): Promise<void> {
  const db = requireStore();
  const id = pageId(bookId, page);
  const sealed = encryptBytes(bookSecret(), context(bookId, page), image);
  const previous = await db.get<PageRecord>(id);
  const record: PageRecord = {
    _id: id,
    _type: "bookPage",
    book: { _type: "reference", _ref: bookId },
    pageNumber: page,
    file: await db.putFile("page.bin", sealed),
  };
  await db.replace(record);
  // Best effort: an orphaned encrypted file is harmless.
  if (previous && !isDemo) await db.remove(previous.file).catch(() => {});
}

export async function countSavedPages(bookId: string, total: number): Promise<number> {
  const ids = Array.from({ length: total }, (_, i) => pageId(bookId, i + 1));
  const records = await requireStore().getMany<PageRecord>(ids);
  return records.filter(Boolean).length;
}

async function download(url: string): Promise<Buffer> {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Book file returned ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function loadPlainPage(book: SanityBook, page: number): Promise<Buffer> {
  if (book.protectedAt && isBookEncryptionReady) {
    const db = requireStore();
    const record = await db.get<PageRecord>(pageId(book._id, page));
    if (record) {
      return decryptBytes(bookSecret(), context(book._id, page), await db.getFile(record.file));
    }
    if (isDemo) return demoPage(page);
    throw new Error(`Page ${page} of ${book.slug} is missing`);
  }

  // Books uploaded before encryption existed. Can be deleted once every book
  // has been re-uploaded through the dashboard.
  const cached = await getEbookPageCache(book._id, page);
  if (cached?.image?.asset?.url) return download(cached.image.asset.url);
  const pdfUrl = book.ebookFile?.asset?.url;
  if (!pdfUrl) throw new Error(`Book ${book.slug} has no readable file`);
  const { renderPdfPageToPng } = await import("@/lib/ebook-render");
  return renderPdfPageToPng(new Uint8Array(await download(pdfUrl)), page);
}

export async function getStampedPage(
  book: SanityBook,
  page: number,
  label: string
): Promise<Buffer> {
  const pageKey = `${book._id}:${book.protectedAt ?? "legacy"}:${page}`;
  const stampedKey = `${pageKey}:${label}`;
  const ready = stampedPages.get(stampedKey);
  if (ready) return ready;

  return flights.run(stampedKey, async () => {
    let plain = plainPages.get(pageKey);
    if (!plain) {
      plain = await flights.run(pageKey, () => loadPlainPage(book, page));
      plainPages.set(pageKey, plain);
    }
    const stamped = await stampPage(plain, label);
    stampedPages.set(stampedKey, stamped);
    return stamped;
  });
}

// A server without fonts draws no text at all, and would send out pages with
// no watermark. Checked once per process; pages are refused until it passes.
let fontCheck: Promise<void> | undefined;

function requireFonts(): Promise<void> {
  fontCheck ??= (async () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><text x="4" y="30" font-family="sans-serif" font-size="28">Aa</text></svg>`;
    const { channels } = await sharp(Buffer.from(svg)).stats();
    if (!channels[3] || channels[3].max === 0) {
      fontCheck = undefined;
      throw new Error("No fonts installed: watermarks cannot be drawn. Install fonts-dejavu-core.");
    }
  })();
  return fontCheck;
}

// The buyer's email is burned into the pixels. Any leaked photo or copy of a
// page identifies whose copy it was.
async function stampPage(image: Buffer, label: string): Promise<Buffer> {
  await requireFonts();
  const { width = 1200, height = 1600 } = await sharp(image).metadata();
  const safe = label.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const size = Math.max(16, Math.round(width / 46));
  const stepX = Math.round(label.length * size * 0.62) + size * 4;
  const stepY = size * 9;
  let marks = "";
  for (let y = -height, row = 0; y < height * 2; y += stepY, row++) {
    for (let x = -width - (row % 2) * (stepX / 2); x < width * 2; x += stepX) {
      marks += `<text x="${Math.round(x)}" y="${y}">${safe}</text>`;
    }
  }
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><g transform="rotate(-28 ${width / 2} ${height / 2})" font-family="sans-serif" font-size="${size}" fill="#0b3d91" fill-opacity="0.15">${marks}</g><text x="${width / 2}" y="${height - size}" text-anchor="middle" font-family="sans-serif" font-size="${Math.round(size * 0.8)}" fill="#0b3d91" fill-opacity="0.6">Licensed to ${safe}</text></svg>`;
  return sharp(image)
    .composite([{ input: Buffer.from(overlay) }])
    .webp({ quality: 80, effort: 2 })
    .toBuffer();
}

function demoPage(page: number): Promise<Buffer> {
  const lines = Array.from(
    { length: 16 },
    (_, i) =>
      `<rect x="130" y="${420 + i * 62}" width="${i % 5 === 4 ? 560 : 940}" height="16" rx="8" fill="#d8deea"/>`
  ).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600"><rect width="1200" height="1600" fill="#fffdf8"/><text x="130" y="230" font-family="serif" font-size="64" font-weight="700" fill="#0b3d91">Sample Book</text><text x="130" y="320" font-family="serif" font-size="40" fill="#b8962f">Page ${page}</text>${lines}</svg>`;
  return sharp(Buffer.from(svg)).webp().toBuffer();
}
