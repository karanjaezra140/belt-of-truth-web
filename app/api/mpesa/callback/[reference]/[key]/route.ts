import { NextResponse } from "next/server";
import { callbackKey, getOrder, isReference, settleOrder } from "@/lib/orders";
import { isCheckoutReady } from "@/lib/config";
import { safeEqual } from "@/lib/crypto";
import { readCallback } from "@/lib/daraja";
import { fail } from "@/lib/api";

// Safaricom calls this when a PIN prompt is finished. It does not sign its
// messages, so every order gets its own secret address that only Safaricom is
// told. Without the right key the message is thrown away.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ reference: string; key: string }> }
) {
  const { reference, key } = await params;
  if (!isCheckoutReady) return fail("Not configured", 503);
  if (!isReference(reference) || !safeEqual(key, callbackKey(reference))) {
    return fail("Not found", 404);
  }
  const result = readCallback(await request.json().catch(() => null));
  if (!result) return fail("Unreadable message", 400);

  try {
    const order = await getOrder(reference);
    if (!order || (order.pushId && order.pushId !== result.requestId)) {
      console.error("M-Pesa message does not match an order:", reference);
    } else {
      await settleOrder(reference, {
        reference,
        status: result.paid ? "success" : "failed",
        amount: Math.round((result.amountKes ?? 0) * 100),
        currency: "KES",
        paid_at: new Date().toISOString(),
        gateway_response: result.reason,
        receipt: result.receipt,
      });
    }
  } catch (error) {
    // The waiting screen and the dashboard can still ask Safaricom directly.
    console.error("Could not settle order:", reference, error);
    return fail("Try again", 500);
  }
  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
}