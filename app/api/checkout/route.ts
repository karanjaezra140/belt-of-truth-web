import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { isCardReady, isCheckoutReady, isDemo, usesDaraja } from "@/lib/config";
import { sendPush } from "@/lib/daraja";
import { callbackKey, createOrder } from "@/lib/orders";
import { chargeMpesa, startHostedPayment } from "@/lib/paystack";
import { normalizeKenyanPhone } from "@/lib/phone";
import { CartError, priceCart, type CatalogueItem } from "@/lib/pricing";
import { allowRequest, clientIp } from "@/lib/rate-limit";
import { getCatalogue, getSiteSettings, isReadable } from "@/lib/sanity/queries";
import { SITE_URL } from "@/lib/site-config";
import { requireStore } from "@/lib/store";
import { checkoutSchema } from "@/lib/validation/checkout";

export async function POST(request: Request) {
  if (!isCheckoutReady) {
    return fail("Online payment is not switched on yet. Please contact us directly.", 503);
  }

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Please check your details.", 400);
  }
  const input = parsed.data;
  const phone = normalizeKenyanPhone(input.phone) ?? undefined;
  if (input.method === "card" && !isCardReady) {
    return fail("Card payment is not available yet. Please pay with M-Pesa.", 503);
  }

  // Stops anyone using the form to spam a stranger's phone with PIN prompts.
  const allowed =
    (await allowRequest(`pay-ip:${clientIp(request)}`, 15, 600)) &&
    (!phone || (await allowRequest(`pay-phone:${phone}`, 5, 600)));
  if (!allowed) return fail("Too many attempts. Please wait ten minutes and try again.", 429);

  const provider = input.method === "mpesa" && usesDaraja ? ("daraja" as const) : ("paystack" as const);
  const base = { name: input.name, email: input.email, phone, method: input.method, provider };
  let order;
  try {
    if (input.type === "donation") {
      order = await createOrder({
        ...base,
        kind: "donation",
        lines: [],
        deliveryKes: 0,
        totalKes: input.amountKes,
      });
    } else {
      const [{ books, products }, { deliveryFeeKes }] = await Promise.all([
        getCatalogue(),
        getSiteSettings(),
      ]);
      const catalogue: CatalogueItem[] = [
        ...books.map((book) => ({
          kind: "book" as const,
          id: book._id,
          slug: book.slug,
          title: book.title,
          priceKes: book.priceKes,
          available: isReadable(book),
        })),
        ...products.map((product) => ({
          kind: "product" as const,
          id: product._id,
          slug: product.slug,
          title: product.title,
          priceKes: product.priceKes,
          available: product.inStock,
          sizes: product.sizes,
          colours: product.colours,
        })),
      ];
      const priced = priceCart(input.items, catalogue, deliveryFeeKes);
      const needsDelivery = priced.lines.some((line) => line.kind === "product");
      if (needsDelivery) {
        if (!phone) return fail("Please enter a phone number so we can arrange delivery.", 400);
        if (!input.delivery?.town || !input.delivery.address) {
          return fail("Please enter your town and delivery address.", 400);
        }
      }
      order = await createOrder({
        ...base,
        kind: "cart",
        lines: priced.lines,
        deliveryKes: priced.deliveryKes,
        totalKes: priced.totalKes,
        delivery: needsDelivery ? input.delivery : undefined,
      });
    }
  } catch (error) {
    if (error instanceof CartError) return fail(error.message, 409);
    console.error("Could not create order:", error);
    return fail("We could not start your order. Nothing was charged. Please try again.", 500);
  }

  const payment = {
    email: order.email,
    amountKes: order.totalKes,
    reference: order.reference,
  };
  let authorizationUrl: string | undefined;

  if (isDemo) {
    if (input.method === "card") authorizationUrl = `/thank-you?reference=${order.reference}`;
  } else if (provider === "daraja") {
    let push;
    try {
      push = await sendPush({
        phone: phone!,
        amountKes: order.totalKes,
        callbackUrl: `${SITE_URL}/api/mpesa/callback/${order.reference}/${callbackKey(order.reference)}`,
      });
    } catch (error) {
      // As below: no answer does not mean no prompt, so keep waiting.
      console.error("Safaricom did not answer:", order.reference, error);
    }
    if (push && "error" in push) {
      console.error("Safaricom refused the prompt:", order.reference, push.error);
      await markFailed(order._id, push.error);
      return fail("M-Pesa could not send the prompt. Check the number and try again.", 502);
    }
    if (push) {
      // If this fails, Safaricom's callback still completes the order.
      await requireStore()
        .update(order._id, { set: { pushId: push.requestId } })
        .catch((error) => console.error("Could not save the prompt id:", order.reference, error));
    }
  } else if (input.method === "mpesa") {
    try {
      const reply = await chargeMpesa({ ...payment, phone: phone! });
      if (!reply.status || reply.data?.status === "failed") {
        await markFailed(order._id, reply.message);
        return fail("M-Pesa could not send the prompt. Check the number and try again.", 502);
      }
    } catch (error) {
      // No answer does not mean no prompt: the customer may still be looking
      // at one. Keep waiting on this order rather than risk charging twice.
      console.error("M-Pesa request did not answer:", order.reference, error);
    }
  } else {
    const reply = await startHostedPayment({
      ...payment,
      callbackUrl: `${SITE_URL}/thank-you`,
    }).catch(() => null);
    if (!reply?.status || !reply.data) {
      await markFailed(order._id, reply?.message ?? "Card page unavailable");
      return fail("The card payment page could not be opened. Please try again.", 502);
    }
    authorizationUrl = reply.data.authorization_url;
  }

  const response = NextResponse.json({
    reference: order.reference,
    totalKes: order.totalKes,
    authorizationUrl,
  });
  // Remembers which browser placed this order (see ./status).
  response.cookies.set("bt_order", order.reference, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });
  return response;
}

const markFailed = (id: string, reason: string) =>
  requireStore()
    .update(id, { set: { status: "failed", failureReason: reason } })
    .catch((error) => console.error("Could not mark order failed:", error));
