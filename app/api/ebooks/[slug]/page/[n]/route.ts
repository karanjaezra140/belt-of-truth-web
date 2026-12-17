import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/admin-session";
import { fail } from "@/lib/api";
import { getStampedPage } from "@/lib/book-pages";
import { allowRequest } from "@/lib/rate-limit";
import { getAccessFast, getReader } from "@/lib/reader";
import { getCatalogue, isReadable } from "@/lib/sanity/queries";

type Props = { params: Promise<{ slug: string; n: string }> };

// One watermarked page image, for someone who owns the book.
export async function GET(_request: Request, { params }: Props) {
  const { slug, n } = await params;
  const page = Number(n);
  if (!Number.isInteger(page) || page < 1) return fail("Invalid page number", 400);

  const reader = await getReader().catch(() => null);
  const isAdmin = verifyAdminSession((await cookies()).get(ADMIN_COOKIE_NAME)?.value);
  if (!reader && !isAdmin) return fail("Please sign in to your library.", 401);

  const book = (await getCatalogue()).books.find((b) => b.slug === slug);
  if (!book || !isReadable(book)) return fail("Book not found", 404);
  if (book.ebookPageCount && page > book.ebookPageCount) return fail("No such page", 404);

  let label = "Admin preview";
  if (!isAdmin) {
    if (!(await getAccessFast(reader!, book._id))) return fail("Access denied", 403);
    // Generous for reading or saving a book; stops bulk copying by a script.
    if (!(await allowRequest(`page:${reader!.email}`, 900, 3600))) {
      return fail("Too many pages requested. Please try again later.", 429);
    }
    label = reader!.email;
  }

  try {
    const image = await getStampedPage(book, page, label);
    return new NextResponse(new Uint8Array(image), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Could not serve page:", slug, page, error);
    return fail("This page could not be loaded.", 502);
  }
}
