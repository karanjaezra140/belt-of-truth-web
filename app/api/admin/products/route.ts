import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { denyUnlessAdmin, fail, readImage, slugField, uniqueSlug } from "@/lib/api";
import { forgetCatalogue, getProducts } from "@/lib/sanity/queries";
import { requireStore } from "@/lib/store";

const list = (value: FormDataEntryValue | null) =>
  [...new Set(String(value ?? "").split(",").map((part) => part.trim()).filter(Boolean))].slice(0, 20);

function refresh() {
  forgetCatalogue();
  revalidatePath("/shop");
  revalidatePath("/");
}

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const form = await request.formData().catch(() => null);
  if (!form) return fail("Invalid form submission.", 400);

  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const category = String(form.get("category") ?? "").trim() || "Other";
  const priceKes = Number(form.get("priceKes"));
  if (!title || !description || !Number.isInteger(priceKes) || priceKes <= 0) {
    return fail("Please fill in a name, description, and a price in whole shillings.", 400);
  }
  const photo = await readImage(form.get("photo"));
  if (typeof photo === "string") return fail(photo, 400);

  try {
    const db = requireStore();
    const slug = uniqueSlug(title, (await getProducts()).map((product) => product.slug));
    const file = form.get("photo") as File;
    const image = await db.putImage(file.name, file.type, photo);
    await db.replace({
      _id: randomUUID(),
      _type: "product",
      title,
      slug: slugField(slug),
      category,
      description,
      priceKes,
      images: [{ ...image, _key: randomUUID() }],
      sizes: list(form.get("sizes")),
      colours: list(form.get("colours")),
      inStock: true,
    });
    refresh();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to create product:", error);
    return fail("Could not save the product. Please try again.", 500);
  }
}

/** Mark a product as in stock or sold out. */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const product = (await getProducts()).find((item) => item._id === body?.id);
  if (!product || typeof body?.inStock !== "boolean") return fail("Product not found.", 404);
  await requireStore().update(product._id, { set: { inStock: body.inStock } });
  refresh();
  return NextResponse.json({ ok: true });
}
