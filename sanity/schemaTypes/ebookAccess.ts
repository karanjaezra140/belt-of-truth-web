import { defineField, defineType } from "sanity";

// One record per buyer per book, written when a payment is confirmed
// (lib/orders.ts). Revoke from the /admin dashboard.
export const ebookAccess = defineType({
  name: "ebookAccess",
  title: "Ebook Access",
  type: "document",
  fields: [
    defineField({ name: "book", title: "Book", type: "reference", to: [{ type: "book" }], readOnly: true }),
    defineField({ name: "bookTitle", title: "Book title", type: "string", readOnly: true }),
    defineField({ name: "buyerEmail", title: "Buyer email", type: "string", readOnly: true }),
    defineField({ name: "reference", title: "Payment reference", type: "string", readOnly: true }),
    defineField({ name: "revoked", title: "Revoked", type: "boolean", initialValue: false }),
    defineField({ name: "createdAt", title: "Created at", type: "datetime", readOnly: true }),
    defineField({
      name: "tokenHash",
      title: "Old link fingerprint",
      description: "Lets links emailed by the first version of the site keep working.",
      type: "string",
      readOnly: true,
      hidden: ({ document }) => !document?.tokenHash,
    }),
  ],
  preview: {
    select: { title: "buyerEmail", subtitle: "bookTitle", revoked: "revoked" },
    prepare({ title, subtitle, revoked }) {
      return { title, subtitle: [subtitle, revoked ? "(revoked)" : null].filter(Boolean).join(" ") };
    },
  },
});
