import { defineField, defineType } from "sanity";

export const devotion = defineType({
  name: "devotion",
  title: "Daily Devotion",
  type: "document",
  fields: [
    defineField({
      name: "date",
      title: "Day to show it",
      description: "You can write ahead. Days without a devotion show a built-in one.",
      type: "date",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (rule) => rule.required().max(80),
    }),
    defineField({
      name: "verse",
      title: "Scripture",
      description: "The words of the verse, without quotation marks.",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "ref",
      title: "Where it is found",
      description: "Include the version, e.g. John 3:16 (NIV)",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "message",
      title: "Devotion",
      type: "text",
      rows: 8,
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "prayer", title: "Prayer (optional)", type: "text", rows: 3 }),
  ],
  orderings: [{ title: "Newest day first", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "date" } },
});