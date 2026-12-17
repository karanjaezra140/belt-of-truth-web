import { defineField, defineType } from "sanity";
import { PRODUCT_CATEGORIES } from "@/lib/site-config";

export const product = defineType({
  name: "product",
  title: "Shop Product",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "title", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "category",
      title: "Category",
      type: "string",
      options: { list: PRODUCT_CATEGORIES },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "images",
      title: "Photos",
      description: "The first photo is the main one. The second appears when someone hovers.",
      type: "array",
      of: [{ type: "image", options: { hotspot: true } }],
      validation: (rule) => rule.max(6),
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "priceKes",
      title: "Price (KES)",
      type: "number",
      validation: (rule) => rule.required().positive().integer(),
    }),
    defineField({
      name: "sizes",
      title: "Sizes (leave empty if it has none)",
      type: "array",
      of: [{ type: "string" }],
      options: { layout: "tags" },
    }),
    defineField({
      name: "colours",
      title: "Colours (leave empty if there is only one)",
      type: "array",
      of: [{ type: "string" }],
      options: { layout: "tags" },
    }),
    defineField({ name: "inStock", title: "In stock", type: "boolean", initialValue: true }),
    defineField({ name: "order", title: "Display order", type: "number", initialValue: 0 }),
  ],
  preview: {
    select: { title: "title", price: "priceKes", media: "images.0", inStock: "inStock" },
    prepare({ title, price, media, inStock }) {
      return {
        title,
        subtitle: `KSh ${price ?? "?"}${inStock === false ? " (sold out)" : ""}`,
        media,
      };
    },
  },
});
