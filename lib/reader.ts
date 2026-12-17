import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { isDemo, readerSecret } from "@/lib/config";
import { sha256, signToken, verifyToken } from "@/lib/crypto";
import { LruCache } from "@/lib/dsa/lru";
import { sanityWriteClient } from "@/lib/sanity/client";
import { shared } from "@/lib/shared";
import { PRIVATE, requireStore } from "@/lib/store";

// Who is reading, and what may they open?

const COOKIE = "bt_reader";
const DAY = 24 * 60 * 60 * 1000;
const SESSION_MS = 60 * DAY;
const EMAIL_LINK_MS = 30 * DAY;

/** `books` limits the session to those titles (used right after checkout, when
 *  the email address has been typed but not yet proven). */
export type Reader = { email: string; books?: string[]; exp: number };

export type AccessRecord = {
  _id: string;
  _type: "ebookAccess";
  book?: { _type: "reference"; _ref: string };
  bookTitle?: string;
  buyerEmail: string;
  reference?: string;
  createdAt?: string;
  revoked?: boolean;
};

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const accessId = (email: string, bookId: string) =>
  `${PRIVATE}access.${sha256(`${normalizeEmail(email)}|${bookId}`).slice(0, 40)}`;

export async function getReader(): Promise<Reader | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  return value ? verifyToken<Reader>(readerSecret(), "reader-session", value) : null;
}

export function setReaderCookie(response: NextResponse, email: string, books?: string[]) {
  const payload = {
    email: normalizeEmail(email),
    ...(books ? { books } : {}),
    exp: Date.now() + SESSION_MS,
  };
  response.cookies.set(COOKIE, signToken(readerSecret(), "reader-session", payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export function clearReaderCookie(response: NextResponse) {
  response.cookies.delete(COOKIE);
}

// Deterministic for a given purchase, so a retried email is byte-identical.
export const signEmailLink = (email: string, issuedAt: number) =>
  signToken(readerSecret(), "email-link", {
    email: normalizeEmail(email),
    exp: issuedAt + EMAIL_LINK_MS,
  });

export const readEmailLink = (token: string | null) =>
  verifyToken<{ email: string; exp: number }>(readerSecret(), "email-link", token);

// Purchases made before this version used random ids. Matching them by email
// keeps every existing buyer's access working.
async function legacyAccess(email: string): Promise<AccessRecord[]> {
  if (isDemo || !sanityWriteClient) return [];
  return sanityWriteClient.fetch<AccessRecord[]>(
    `*[_type == "ebookAccess" && !(_id in path("private.**")) && lower(buyerEmail) == $email]`,
    { email }
  );
}

/** Live (not revoked) access for one reader, keyed by book id. */
export async function getAccess(
  reader: Pick<Reader, "email" | "books">,
  bookIds: string[]
): Promise<Map<string, AccessRecord>> {
  const wanted = reader.books ? bookIds.filter((id) => reader.books!.includes(id)) : bookIds;
  const found = new Map<string, AccessRecord>();
  if (wanted.length === 0) return found;

  const records = await requireStore().getMany<AccessRecord>(
    wanted.map((id) => accessId(reader.email, id))
  );
  const decided = new Set<string>();
  records.forEach((record, i) => {
    if (!record) return;
    decided.add(wanted[i]);
    if (!record.revoked) found.set(wanted[i], record);
  });

  if (decided.size < wanted.length) {
    for (const record of await legacyAccess(reader.email)) {
      const id = record.book?._ref;
      if (id && wanted.includes(id) && !decided.has(id) && !record.revoked) found.set(id, record);
    }
  }
  return found;
}

// Page turns re-check access at most every 30 seconds per reader and book, so
// a revoked reader is cut off within 30 seconds without a lookup per page.
const recentAccess = shared(
  "recent-access",
  () => new LruCache<AccessRecord>({ maxSize: 20_000, ttlMs: 30_000 })
);

export async function getAccessFast(reader: Reader, bookId: string): Promise<AccessRecord | null> {
  if (reader.books && !reader.books.includes(bookId)) return null;
  const key = accessId(reader.email, bookId);
  const cached = recentAccess.get(key);
  if (cached) return cached;
  const record = (await getAccess(reader, [bookId])).get(bookId) ?? null;
  if (record) recentAccess.set(key, record);
  return record;
}

export const forgetAccess = (id: string) => recentAccess.delete(id);
