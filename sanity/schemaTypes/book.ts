import { defineField, defineType } from "sanity";

export const book = defineType({
  name: "book",
  title: "Book",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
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
      name: "cover",
      title: "Cover image",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "priceKes",
      title: "Price (KES)",
      type: "number",
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: "order",
      title: "Display order",
      type: "number",
      initialValue: 0,
    }),
    defineField({
      name: "protectedAt",
      title: "Pages secured on",
      description:
        "Filled in automatically. To add or replace the book's pages, use the /admin dashboard (Books → Upload PDF). Never upload the PDF here: files in this Studio can be opened by anyone who has the link.",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "ebookPageCount",
      title: "Number of pages",
      type: "number",
      readOnly: true,
    }),
    defineField({
      name: "ebookFile",
      title: "Old PDF (publicly reachable, re-upload through /admin to remove)",
      type: "file",
      readOnly: true,
      hidden: ({ document }) => !document?.ebookFile,
    }),
  ],
  orderings: [
    {
      title: "Display order",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: { title: "title", price: "priceKes", media: "cover" },
    prepare({ title, price, media }) {
      return { title, subtitle: price ? `KSh ${price}` : undefined, media };
    },
  },
});
