import { groq } from "next-sanity";
import { isDemo } from "@/lib/config";
import { addDays, nairobiDate } from "@/lib/dates";
import { devotionFor, type DatedDevotion } from "@/lib/devotions";
import { LruCache } from "@/lib/dsa/lru";
import { SingleFlight } from "@/lib/dsa/single-flight";
import { shared } from "@/lib/shared";
import { currentNotices, type Notice } from "@/lib/notices";
import { normalizeKenyanPhone } from "@/lib/phone";
import {
  CORE_VALUES,
  FOCUS_AREAS,
  FOUNDER,
  FREE_RESOURCES,
  IMPACT_STATS,
  PROGRAMS,
  WHATSAPP_NUMBER,
} from "@/lib/site-config";
import { requireStore } from "@/lib/store";
import { arrangeTeam, type TeamMember } from "@/lib/team";
import { sanityClient, sanityWriteClient } from "./client";
import type { ImageRef } from "./image";
import type {
  SanityBook,
  SanityCoreValue,
  SanityEbookPage,
  SanityFocusArea,
  SanityFreeResource,
  SanityProduct,
  SanityProgram,
  SanityTestimony,
  SiteSettings,
  Stat,
} from "./types";

// Public website content. Editors can leave any field half-filled, so results
// are cleaned here once and pages never have to defend against gaps.

async function query<T>(groqQuery: string, params: Record<string, unknown> = {}): Promise<T[]> {
  if (!sanityClient) return [];
  return (await sanityClient.fetch<T[] | null>(groqQuery, params)) ?? [];
}

const withIds = <T extends object>(items: readonly T[]) =>
  items.map((item, i) => ({ _id: `fallback-${i}`, ...item }));

// "School and Campus Mission" and "School & Campus Missions" are the same thing.
const titleKey = (title: string) =>
  title
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/s\b/g, "");

/**
 * Built-in entries stay visible until enough of your own have been added, so
 * adding the first item in the Studio does not hide all the others.
 */
function mergeWithDefaults<T extends { title: string; emoji?: string; description?: string }>(
  own: T[],
  defaults: T[],
  enough = 3
): T[] {
  const builtIn = new Map(defaults.map((item) => [titleKey(item.title), item]));
  const merged = own
    .filter((item) => item.title)
    .map((item) => {
      const match = builtIn.get(titleKey(item.title));
      builtIn.delete(titleKey(item.title));
      if (!match) return item;
      const isPlaceholder = !item.description || item.description === item.title;
      return {
        ...item,
        emoji: item.emoji || match.emoji,
        description: isPlaceholder ? match.description : item.description,
      };
    });
  return merged.length >= enough ? merged : [...merged, ...builtIn.values()];
}

export async function getPrograms(): Promise<SanityProgram[]> {
  return mergeWithDefaults(
    await query<SanityProgram>(
      groq`*[_type == "program"] | order(order asc) { _id, title, emoji, description, image }`
    ),
    withIds(PROGRAMS)
  );
}

// The old Mental Health photo, taken off the site on request. Uploading a new
// photo for that focus area shows the new one straight away.
const REMOVED_PHOTO = "image-9665ae94aefc7cf098079aae6e76df85718dbf6b-287x189-png";

export async function getFocusAreas(): Promise<SanityFocusArea[]> {
  return mergeWithDefaults(
    await query<SanityFocusArea>(
      groq`*[_type == "focusArea"] | order(order asc) {
        _id, title, emoji, description, "image": select(image.asset._ref != $removed => image)
      }`,
      { removed: REMOVED_PHOTO }
    ),
    withIds(FOCUS_AREAS)
  );
}

export async function getFreeResources(): Promise<SanityFreeResource[]> {
  return mergeWithDefaults(
    await query<SanityFreeResource>(
      groq`*[_type == "freeResource"] | order(order asc) {
        _id, title, emoji, description, image, "link": coalesce(file.asset->url, url)
      }`
    ),
    withIds(FREE_RESOURCES)
  );
}

export async function getCoreValues(): Promise<SanityCoreValue[]> {
  return mergeWithDefaults(
    await query<SanityCoreValue>(
      groq`*[_type == "coreValue"] | order(order asc) { _id, title, description }`
    ),
    withIds(CORE_VALUES)
  );
}

export function getTestimonies(): Promise<SanityTestimony[]> {
  return query<SanityTestimony>(
    groq`*[_type == "testimony" && defined(slug.current)] | order(publishedAt desc) {
      _id, title, "slug": slug.current, authorName, programTag,
      coverImage, excerpt, "publishedAt": coalesce(publishedAt, _createdAt)
    }`
  );
}

export async function getTestimonyBySlug(slug: string): Promise<SanityTestimony | null> {
  const [testimony] = await query<SanityTestimony>(
    groq`*[_type == "testimony" && slug.current == $slug][0...1] {
      _id, title, "slug": slug.current, authorName, programTag,
      coverImage, excerpt, body, "publishedAt": coalesce(publishedAt, _createdAt)
    }`,
    { slug }
  );
  return testimony ?? null;
}

// ── Devotions, team and notifications ────────────────────────────────────

export type DevotionDays = { today: string; days: DatedDevotion[] };

/**
 * Today's devotion with a few days either side. The browser picks the day, so
 * a page cached before midnight still shows the right one afterwards.
 */
export async function getDevotions(daysBack: number): Promise<DevotionDays> {
  const today = nairobiDate(Date.now());
  const from = addDays(today, -daysBack);
  const own = await query<DatedDevotion>(
    groq`*[_type == "devotion" && date >= $from && date <= $to
      && defined(title) && defined(verse) && defined(ref) && defined(message)
    ] | order(_updatedAt desc) { date, title, verse, ref, message, prayer }`,
    { from, to: addDays(today, 3) }
  );
  const dates = Array.from({ length: daysBack + 4 }, (_, i) => addDays(from, i));
  return { today, days: dates.map((date) => devotionFor(date, own)) };
}

export async function getTeam(): Promise<TeamMember<ImageRef>[]> {
  return arrangeTeam(
    await query<TeamMember<ImageRef>>(
      groq`*[_type == "teamMember"] | order(order asc, _createdAt asc) { _id, name, role, photo, bio }`
    )
  );
}

const SAMPLE_NOTICE: Notice<ImageRef> = {
  _id: "demo-notice",
  title: "Sample notification",
  message: "Shown in demo mode only, until you add your first notification in the Studio.",
  emoji: "📣",
  link: "/devotion",
  linkLabel: "Read today's devotion",
  publishedAt: "2026-12-17T06:00:00.000Z",
};

export async function getNotices(): Promise<Notice<ImageRef>[]> {
  const notices = currentNotices(
    await query<Notice<ImageRef>>(
      groq`*[_type == "notice" && dateTime(publishedAt) <= dateTime(now())
        && (!defined(expiresAt) || dateTime(expiresAt) > dateTime(now()))
      ] | order(publishedAt desc)[0...50] {
        _id, title, message, emoji, image, link, linkLabel, publishedAt, expiresAt
      }`
    ),
    Date.now()
  );
  return notices.length === 0 && isDemo ? [SAMPLE_NOTICE] : notices;
}

// ── Things for sale ──────────────────────────────────────────────────────

export async function getBooks(): Promise<SanityBook[]> {
  const books = isDemo
    ? await requireStore().list<SanityBook & { _type: string }>("book", 100)
    : await query<SanityBook>(
        groq`*[_type == "book" && defined(slug.current)] | order(order asc) {
          _id, title, "slug": slug.current, cover, description, priceKes,
          ebookPageCount, protectedAt, "ebookFile": ebookFile{ asset->{ "_ref": _id, url } }
        }`
      );
  return books.filter((book) => book.title && book.priceKes > 0);
}

export async function getProducts(): Promise<SanityProduct[]> {
  const products = isDemo
    ? await requireStore().list<SanityProduct & { _type: string }>("product", 200)
    : await query<SanityProduct>(
        groq`*[_type == "product" && defined(slug.current)] | order(order asc, _createdAt desc) {
          _id, title, "slug": slug.current, category, description, priceKes,
          images, sizes, colours, "inStock": coalesce(inStock, true)
        }`
      );
  return products
    .filter((product) => product.title && product.priceKes > 0)
    .map((product) => ({ ...product, category: product.category || "Other" }));
}

/** A book can be opened once its pages (or an old-style PDF) are in place. */
export const isReadable = (book: SanityBook) =>
  Boolean(book.protectedAt || book.ebookFile?.asset?.url);

// API routes ask for the catalogue on every page turn and checkout, so keep it
// in memory for 30 seconds and share one request between simultaneous callers.
type Catalogue = { books: SanityBook[]; products: SanityProduct[] };
const catalogueCache = shared(
  "catalogue",
  () => new LruCache<Catalogue>({ maxSize: 1, ttlMs: 30_000 })
);
const catalogueFlight = shared("catalogue-flight", () => new SingleFlight<Catalogue>());

export async function getCatalogue() {
  const cached = catalogueCache.get("all");
  if (cached) return cached;
  return catalogueFlight.run("all", async () => {
    const [books, products] = await Promise.all([getBooks(), getProducts()]);
    const catalogue = { books, products };
    catalogueCache.set("all", catalogue);
    return catalogue;
  });
}

export const forgetCatalogue = () => catalogueCache.delete("all");

/** Page images made by the first version of the site (see lib/book-pages.ts). */
export async function getEbookPageCache(
  bookId: string,
  pageNumber: number
): Promise<SanityEbookPage | null> {
  if (!sanityWriteClient) return null;
  return sanityWriteClient.fetch<SanityEbookPage | null>(
    groq`*[_type == "ebookPage" && book._ref == $bookId && pageNumber == $pageNumber][0] {
      _id, pageNumber, image{ asset->{url} }
    }`,
    { bookId, pageNumber }
  );
}

// ── Site settings ────────────────────────────────────────────────────────

export async function getSiteSettings(): Promise<SiteSettings> {
  const [settings] = await query<Partial<SiteSettings>>(
    groq`*[_type == "siteSettings"][0...1] {
      heroImages, heroStats, founderName, founderPhoto, founderBio, contactEmail, whatsappNumber,
      deliveryFeeKes, missionVisionPhoto, missionVisionVideo{ asset->{url} },
      contactHeroPhoto, contactHeroVideo{ asset->{url} }
    }`
  );
  const stats = (settings?.heroStats ?? []).filter((stat): stat is Stat =>
    Boolean(stat?.number && stat?.label)
  );
  return {
    ...settings,
    heroImages: settings?.heroImages ?? [],
    heroStats: stats.length ? stats : [...IMPACT_STATS],
    founderName: settings?.founderName || FOUNDER.name,
    contactEmail: settings?.contactEmail || undefined,
    whatsappNumber: (
      normalizeKenyanPhone(settings?.whatsappNumber ?? "") ?? normalizeKenyanPhone(WHATSAPP_NUMBER)
    )?.slice(1),
    deliveryFeeKes: Math.max(0, settings?.deliveryFeeKes ?? 0),
  };
}
