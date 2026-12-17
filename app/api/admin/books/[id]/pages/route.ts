import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { denyUnlessAdmin, fail, readImage } from "@/lib/api";
import { countSavedPages, saveBookPage } from "@/lib/book-pages";
import { isBookEncryptionReady, isDemo } from "@/lib/config";
import { runPool } from "@/lib/dsa/pool";
import { sanityWriteClient } from "@/lib/sanity/client";
import { forgetCatalogue } from "@/lib/sanity/queries";
import { requireStore, type StoredDoc } from "@/lib/store";

// The dashboard turns the PDF into page pictures inside the admin's browser
// and sends them here one by one. The PDF itself is never uploaded anywhere.

type Props = { params: Promise<{ id: string }> };
type StoredBook = StoredDoc & { ebookFile?: { asset?: { _ref?: string } } };

const MAX_PAGES = 1000;

async function check(id: string) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  if (!isBookEncryptionReady) return fail("BOOK_ENCRYPTION_KEY is not configured.", 503);
  if ((await requireStore().get(id))?._type !== "book") return fail("Book not found.", 404);
  return null;
}

/** Save one page. */
export async function POST(request: Request, { params }: Props) {
  const { id } = await params;
  const problem = await check(id);
  if (problem) return problem;

  const form = await request.formData().catch(() => null);
  const page = Number(form?.get("page"));
  if (!form || !Number.isInteger(page) || page < 1 || page > MAX_PAGES) {
    return fail("Invalid page.", 400);
  }
  const image = await readImage(form.get("image"));
  if (typeof image === "string") return fail(image, 400);

  try {
    await saveBookPage(id, page, image);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to save book page:", id, page, error);
    return fail(`Page ${page} could not be saved.`, 500);
  }
}

/** All pages sent: switch readers over, then remove the old public PDF. */
export async function PUT(request: Request, { params }: Props) {
  const { id } = await params;
  const problem = await check(id);
  if (problem) return problem;

  const body = await request.json().catch(() => null);
  const pages = Number(body?.pages);
  if (!Number.isInteger(pages) || pages < 1 || pages > MAX_PAGES) return fail("Invalid page.", 400);

  try {
    const saved = await countSavedPages(id, pages);
    if (saved !== pages) return fail(`Only ${saved} of ${pages} pages arrived. Try again.`, 409);

    const book = await requireStore().get<StoredBook>(id);
    await requireStore().update(id, {
      set: { ebookPageCount: pages, protectedAt: new Date().toISOString() },
      unset: ["ebookFile"],
    });
    const leftovers = isDemo ? 0 : await removePublicCopies(id, book?.ebookFile?.asset?._ref);
    forgetCatalogue();
    revalidatePath("/resources");
    return NextResponse.json({ ok: true, leftovers });
  } catch (error) {
    console.error("Failed to finish book upload:", id, error);
    return fail("The pages are saved but the book could not be switched over. Try again.", 500);
  }
}

/** Deletes the first version's unencrypted files. Returns how many could not be removed. */
async function removePublicCopies(bookId: string, pdf?: string): Promise<number> {
  const client = sanityWriteClient!;
  const old = await client.fetch<{ _id: string; asset?: string }[]>(
    `*[_type == "ebookPage" && book._ref == $bookId]{ _id, "asset": image.asset._ref }`,
    { bookId }
  );
  let failed = 0;
  const removeQuietly = async (documentId: string) => {
    await client.delete(documentId).catch((error) => {
      failed++;
      console.error("Could not delete old file:", documentId, error);
    });
  };
  await runPool(old, 4, async ({ _id, asset }) => {
    await removeQuietly(_id);
    if (asset) await removeQuietly(asset);
  });
  if (pdf) await removeQuietly(pdf);
  return failed;
}
