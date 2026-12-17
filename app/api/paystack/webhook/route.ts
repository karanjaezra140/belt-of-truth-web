import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { isCheckoutReady } from "@/lib/config";
import { safeEqual } from "@/lib/crypto";
import { isReference, settleOrder } from "@/lib/orders";

// Paystack calls this the moment a payment succeeds, even if the customer has
// closed the page. The message is only a hint: settleOrder() asks Paystack
// directly before anything is marked as paid.
export async function POST(request: Request) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey || !isCheckoutReady) return fail("Not configured", 503);

  const rawBody = await request.text();
  const expected = createHmac("sha512", secretKey).update(rawBody).digest("hex");
  if (!safeEqual(request.headers.get("x-paystack-signature") ?? "", expected)) {
    return fail("Invalid signature", 401);
  }

  const event = JSON.parse(rawBody) as { event?: string; data?: { reference?: string } };
  const reference = event.data?.reference;

  if (event.event === "charge.success") {
    if (!isReference(reference)) {
      console.error("Payment without a matching order:", reference);
      return NextResponse.json({ received: true });
    }
    try {
      const order = await settleOrder(reference);
      if (!order) console.error("Payment without a matching order:", reference);
    } catch (error) {
      // A non-200 answer makes Paystack try again later. Settling twice is safe.
      console.error("Could not settle order:", reference, error);
      return fail("Try again", 500);
    }
  }

  return NextResponse.json({ received: true });
}
