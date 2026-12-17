import { z } from "zod";
import { normalizeKenyanPhone } from "@/lib/phone";

const buyer = {
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().pipe(z.email("Please enter a valid email address")),
  phone: z.string().trim().max(30).default(""),
  method: z.enum(["mpesa", "card"]),
};

const cartLine = z.object({
  kind: z.enum(["book", "product"]),
  id: z.string().min(1).max(128),
  quantity: z.number().int().min(1).max(20),
  size: z.string().max(40).optional(),
  colour: z.string().max(40).optional(),
});

export const checkoutSchema = z
  .discriminatedUnion("type", [
    z.object({
      type: z.literal("cart"),
      ...buyer,
      items: z.array(cartLine).min(1, "Your cart is empty.").max(50),
      delivery: z
        .object({
          town: z.string().trim().max(80),
          address: z.string().trim().max(200),
          notes: z.string().trim().max(300).optional(),
        })
        .optional(),
    }),
    z.object({
      type: z.literal("donation"),
      ...buyer,
      amountKes: z
        .number("Please enter an amount")
        .int("Please enter a whole number of shillings")
        .min(1, "Please enter an amount")
        .max(250_000, "For gifts above KSh 250,000, please contact us"),
    }),
  ])
  .superRefine((value, ctx) => {
    if (value.method === "mpesa" && !normalizeKenyanPhone(value.phone)) {
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message: "Please enter a valid Safaricom number, e.g. 0712 345 678",
      });
    }
  });
