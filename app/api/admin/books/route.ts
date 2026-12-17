import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { denyUnlessAdmin, fail, readImage, slugField, uniqueSlug } from "@/lib/api";
import { forgetCatalogue, getBooks } from "@/lib/sanity/queries";
import { requireStore } from "@/lib/store";

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const form = await request.formData().catch(() => null);
  if (!form) return fail("Invalid form submission.", 400);

  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const priceKes = Number(form.get("priceKes"));
  if (!title || !description || !Number.isInteger(priceKes) || priceKes <= 0) {
    return fail("Please fill in a title, description, and a price in whole shillings.", 400);
  }
  const cover = await readImage(form.get("cover"));
  if (typeof cover === "string") return fail(cover, 400);

  try {
    const db = requireStore();
    const slug = uniqueSlug(title, (await getBooks()).map((book) => book.slug));
    const coverFile = form.get("cover") as File;
    const id = randomUUID();
    await db.replace({
      _id: id,
      _type: "book",
      title,
      slug: slugField(slug),
      description,
      priceKes,
      cover: await db.putImage(coverFile.name, coverFile.type, cover),
    });
    forgetCatalogue();
    revalidatePath("/resources");
    revalidatePath("/");
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("Failed to create book:", error);
    return fail("Could not save the book. Please try again.", 500);
  }
}
