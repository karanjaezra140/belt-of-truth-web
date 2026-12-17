import { NextResponse } from "next/server";
import { denyUnlessAdmin, fail } from "@/lib/api";
import { getOrder, isReference, sendOrderEmails, settleOrder } from "@/lib/orders";
import { forgetAccess, type AccessRecord } from "@/lib/reader";
import { requireStore } from "@/lib/store";

// Buttons in the dashboard's order and reader tables.
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const { action, id } = (body ?? {}) as { action?: string; id?: string };
  const db = requireStore();

  if (action === "revoke" || action === "restore") {
    const access = id ? await db.get<AccessRecord>(id) : null;
    if (access?._type !== "ebookAccess") return fail("Record not found.", 404);
    await db.update(access._id, { set: { revoked: action === "revoke" } });
    forgetAccess(access._id);
    return NextResponse.json({ ok: true });
  }

  const order = isReference(id) ? await getOrder(id) : null;
  if (!order) return fail("Order not found.", 404);

  if (action === "check") {
    const settled = await settleOrder(order.reference);
    return NextResponse.json({ ok: true, message: `Payment is ${settled?.status}.` });
  }
  if (order.status !== "paid") return fail("This order has not been paid.", 409);

  if (action === "delivered" || action === "undelivered") {
    await db.update(order._id, {
      set: { fulfilment: action === "delivered" ? "delivered" : "new" },
    });
    return NextResponse.json({ ok: true });
  }
  if (action === "email") {
    const before = Date.now();
    const updated = await sendOrderEmails(order, true);
    const sent = updated.buyerEmailedAt && new Date(updated.buyerEmailedAt).getTime() >= before;
    return sent
      ? NextResponse.json({ ok: true, message: `Sent to ${order.email}.` })
      : fail("The email could not be sent. Check the Resend settings.", 502);
  }
  return fail("Unknown action.", 400);
}
