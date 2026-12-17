import { defineField, defineType } from "sanity";
import { isSafeLink } from "@/lib/notices";

export const notice = defineType({
  name: "notice",
  title: "Notification",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (rule) => rule.required().max(80),
    }),
    defineField({
      name: "message",
      title: "Message",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required().max(600),
    }),
    defineField({
      name: "emoji",
      title: "Emoji",
      description: "Shown when there is no photo, e.g. 📣",
      type: "string",
      initialValue: "📣",
    }),
    defineField({
      name: "image",
      title: "Photo (optional)",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "link",
      title: "Link (optional)",
      description: "A page on this site, e.g. /shop, or a full address starting with https://",
      type: "string",
      validation: (rule) =>
        rule.custom((value) =>
          !value || isSafeLink(value) ? true : "Start with / or https://"
        ),
    }),
    defineField({
      name: "linkLabel",
      title: "Words on the link button",
      type: "string",
      placeholder: "Read more",
    }),
    defineField({
      name: "publishedAt",
      title: "Show from",
      description: "Choose a later time to schedule it.",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "expiresAt",
      title: "Remove after (optional)",
      description: "Useful for events. Leave empty to keep it.",
      type: "datetime",
    }),
  ],
  orderings: [
    { title: "Newest first", name: "newest", by: [{ field: "publishedAt", direction: "desc" }] },
  ],
  preview: { select: { title: "title", subtitle: "publishedAt", media: "image" } },
});