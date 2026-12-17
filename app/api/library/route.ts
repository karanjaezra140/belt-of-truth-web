import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/admin-session";
import { fail } from "@/lib/api";
import { getAccess, getReader } from "@/lib/reader";
import { imageUrl } from "@/lib/sanity/image";
import { getCatalogue, isReadable } from "@/lib/sanity/queries";

// What the signed-in reader owns. Called by the Library (website and app).
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const reader = await getReader().catch(() => null);
  const isAdmin = verifyAdminSession((await cookies()).get(ADMIN_COOKIE_NAME)?.value);
  if (!reader && !isAdmin) {
    return NextResponse.json({ signedIn: false, books: [] }, { headers });
  }

  try {
    const readable = (await getCatalogue()).books.filter(isReadable);
    const access = isAdmin
      ? null // admins can preview every book
      : await getAccess(reader!, readable.map((book) => book._id));
    return NextResponse.json(
      {
        signedIn: true,
        preview: isAdmin,
        email: isAdmin ? "Admin preview" : reader!.email,
        limited: !isAdmin && Boolean(reader!.books),
        books: readable
          .filter((book) => !access || access.has(book._id))
          .map((book) => ({
            id: book._id,
            slug: book.slug,
            title: book.title,
            pages: book.ebookPageCount ?? 0,
            cover: imageUrl(book.cover, 400, 560) ?? null,
            version: book.protectedAt ?? "legacy",
          })),
      },
      { headers }
    );
  } catch (error) {
    console.error("Could not load library:", error);
    return fail("Your library could not be loaded. Please try again.", 503);
  }
}
