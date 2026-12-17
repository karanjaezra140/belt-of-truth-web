import { defineField, defineType } from "sanity";

// Written by the checkout (lib/orders.ts). Read-only here: use the /admin
// dashboard to mark deliveries or re-send a book email.
export const order = defineType({
  name: "order",
  title: "Order",
  type: "document",
  readOnly: true,
  fields: [
    defineField({ name: "reference", title: "Reference", type: "string" }),
    defineField({ name: "kind", title: "Kind", type: "string" }),
    defineField({ name: "status", title: "Payment status", type: "string" }),
    defineField({ name: "name", title: "Name", type: "string" }),
    defineField({ name: "email", title: "Email", type: "string" }),
    defineField({ name: "phone", title: "Phone", type: "string" }),
    defineField({ name: "method", title: "Payment method", type: "string" }),
    defineField({
      name: "lines",
      title: "Items",
      type: "array",
      of: [
        {
          type: "object",
          fields: [
            { name: "title", title: "Item", type: "string" },
            { name: "quantity", title: "Quantity", type: "number" },
            { name: "size", title: "Size", type: "string" },
            { name: "colour", title: "Colour", type: "string" },
            { name: "lineKes", title: "Total (KES)", type: "number" },
          ],
        },
      ],
    }),
    defineField({ name: "deliveryKes", title: "Delivery (KES)", type: "number" }),
    defineField({ name: "totalKes", title: "Total (KES)", type: "number" }),
    defineField({
      name: "delivery",
      title: "Deliver to",
      type: "object",
      fields: [
        { name: "town", title: "Town", type: "string" },
        { name: "address", title: "Address", type: "string" },
        { name: "notes", title: "Notes", type: "string" },
      ],
    }),
    defineField({ name: "receipt", title: "M-Pesa receipt", type: "string" }),
    defineField({ name: "fulfilment", title: "Delivery status", type: "string" }),
    defineField({ name: "failureReason", title: "Problem", type: "string" }),
    defineField({ name: "createdAt", title: "Started", type: "datetime" }),
    defineField({ name: "paidAt", title: "Paid", type: "datetime" }),
  ],
  preview: {
    select: { name: "name", total: "totalKes", status: "status" },
    prepare: ({ name, total, status }) => ({ title: name, subtitle: `KSh ${total} (${status})` }),
  },
});
