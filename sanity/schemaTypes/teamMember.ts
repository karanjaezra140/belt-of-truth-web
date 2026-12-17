import { defineField, defineType } from "sanity";
import { TEAM_ROLES } from "@/lib/team";

export const teamMember = defineType({
  name: "teamMember",
  title: "Team Member",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Full name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "role",
      title: "Position",
      type: "string",
      options: { list: TEAM_ROLES },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "photo",
      title: "Photo",
      description: "An upright photo, at least 800 pixels wide. An emoji shows until you add one.",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "bio",
      title: "About this person (optional)",
      type: "text",
      rows: 4,
      validation: (rule) => rule.max(400),
    }),
    defineField({
      name: "order",
      title: "Order among people with the same position",
      type: "number",
      initialValue: 0,
    }),
  ],
  preview: { select: { title: "name", subtitle: "role", media: "photo" } },
});