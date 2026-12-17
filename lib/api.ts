import { NextResponse } from "next/server";
import { isDemo } from "@/lib/config";
import { isAdminRequestAuthenticated } from "@/lib/admin-session";
import { slugify } from "@/lib/slugify";
import { store } from "@/lib/store";

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Returns an error response, or null when the caller is a signed-in admin. */
export async function denyUnlessAdmin(): Promise<NextResponse | null> {
  if (!(await isAdminRequestAuthenticated())) return fail("Please log in again.", 401);
  if (!store) return fail("SANITY_API_TOKEN is not configured.", 503);
  return null;
}

export function uniqueSlug(title: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  const base = slugify(title) || "item";
  let slug = base;
  for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/** Sanity stores slugs as objects; demo records keep the already-flattened form. */
export const slugField = (slug: string) => (isDemo ? slug : { _type: "slug", current: slug });

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Reads an uploaded picture, confirming it really is an image. */
export async function readImage(value: FormDataEntryValue | null): Promise<Buffer | string> {
  if (!(value instanceof File) || value.size === 0) return "Please choose a photo.";
  if (value.size > MAX_UPLOAD_BYTES) return `"${value.name}" is too large (max 4MB).`;
  const bytes = Buffer.from(await value.arrayBuffer());
  try {
    // Loaded only here, so payments and messages never depend on it.
    const { default: sharp } = await import("sharp");
    const { format } = await sharp(bytes).metadata();
    if (!format || !["jpeg", "png", "webp", "avif", "heif"].includes(format)) {
      return `"${value.name}" must be a JPG, PNG or WebP photo.`;
    }
  } catch {
    return `"${value.name}" could not be read as a photo.`;
  }
  return bytes;
}
