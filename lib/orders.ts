import { randomBytes } from "node:crypto";
import { isDemo, readerSecret } from "@/lib/config";
import { hmacHex } from "@/lib/crypto";
import { checkPush } from "@/lib/daraja";
import { SingleFlight } from "@/lib/dsa/single-flight";
import { sendMail } from "@/lib/email";
import { verifyTransaction, type Transaction } from "@/lib/paystack";
import type { PricedLine } from "@/lib/pricing";
import { accessId, normalizeEmail, signEmailLink } from "@/lib/reader";
import { shared } from "@/lib/shared";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";
import { PRIVATE, requireStore, type Change } from "@/lib/store";

// An order is written BEFORE the customer is asked to pay, then moved to
// "paid" only after Paystack or Safaricom confirms it. Their messages to us and
// the customer's waiting screen all call settleOrder(); running it any number
// of times has the same result as running it once.

export type OrderStatus = "pending" | "paid" | "failed" | "review";

export type Order = {
  _id: string;
  _type: "order";
  reference: string;
  kind: "cart" | "donation";
  status: OrderStatus;
  name: string;
  email: string;
  phone?: string;
  method: "mpesa" | "card";
  provider: "paystack" | "daraja";
  lines: (PricedLine & { _key: string })[];
  deliveryKes: number;
  totalKes: number;
  delivery?: { town: string; address: string; notes?: string };
  fulfilment?: "new" | "delivered";
  createdAt: string;
  paidAt?: string;
  buyerEmailedAt?: string;
  adminEmailedAt?: string;
  failureReason?: string;
  /** Safaricom's id for the PIN prompt. Set only when M-Pesa goes through Daraja. */
  pushId?: string;
  receipt?: string;
};

const REFERENCE = /^BOT-[A-Z0-9]{6,12}-[A-F0-9]{12}$/;

export const isReference = (value: unknown): value is string =>
  typeof value === "string" && REFERENCE.test(value);

const orderId = (reference: string) => `${PRIVATE}order.${reference}`;

/** The secret part of the address Safaricom reports this order to. */
export const callbackKey = (reference: string) =>
  hmacHex(readerSecret(), `mpesa-callback.${reference}`).slice(0, 40);

export const getOrder = (reference: string) => requireStore().get<Order>(orderId(reference));

export async function createOrder(
  input: Pick<
    Order,
    "kind" | "name" | "email" | "phone" | "method" | "provider" | "deliveryKes" | "totalKes" | "delivery"
  > & { lines: PricedLine[] }
): Promise<Order> {
  const time = Date.now().toString(36).toUpperCase();
  const reference = `BOT-${time}-${randomBytes(6).toString("hex").toUpperCase()}`;
  const order: Order = {
    ...input,
    _id: orderId(reference),
    _type: "order",
    reference,
    email: normalizeEmail(input.email),
    status: "pending",
    lines: input.lines.map((line, i) => ({ ...line, _key: `line${i}` })),
    createdAt: new Date().toISOString(),
  };
  // JSON round-trip drops undefined fields, which the database rejects.
  await requireStore().replace(JSON.parse(JSON.stringify(order)));
  return order;
}

async function lookUpPayment(order: Order): Promise<Transaction | null> {
  if (isDemo) {
    const age = Date.now() - new Date(order.createdAt).getTime();
    const base = {
      reference: order.reference,
      amount: order.totalKes * 100,
      currency: "KES",
      paid_at: new Date().toISOString(),
    };
    if (age < 6000) return { ...base, status: "ongoing", paid_at: null };
    // Demo phone numbers ending 000 act like a customer who cancels.
    return order.phone?.endsWith("000")
      ? { ...base, status: "failed", gateway_response: "Request cancelled by user" }
      : { ...base, status: "success" };
  }
  if (order.provider === "daraja") {
    // No prompt id yet: the push is still being sent, or Safaricom never answered.
    if (!order.pushId) return null;
    const { state, reason } = await checkPush(order.pushId);
    return {
      reference: order.reference,
      status: { paid: "success", failed: "failed", waiting: "pending" }[state],
      // Safaricom charges exactly what the prompt asked for, which we set.
      amount: Math.round(order.totalKes * 100),
      currency: "KES",
      paid_at: null,
      gateway_response: reason,
    };
  }
  const reply = await verifyTransaction(order.reference);
  return reply.status && reply.data ? reply.data : null;
}

const settling = shared("settling", () => new SingleFlight<Order | null>());

/** `reported` is a result already proven to come from the payment provider. */
export function settleOrder(reference: string, reported?: Transaction): Promise<Order | null> {
  // A report is never merged into a check that is already running without it.
  return settling.run(reported ? `${reference}:reported` : reference, async () => {
    const order = await getOrder(reference);
    if (!order) return null;
    const settled = order.status === "paid" ? order : await confirmPayment(order, reported);
    return settled.status === "paid" ? sendOrderEmails(settled) : settled;
  });
}

async function confirmPayment(order: Order, reported?: Transaction): Promise<Order> {
  if (order.status === "review") return order;
  const payment = reported ?? (await lookUpPayment(order));
  if (!payment) return order;
  const db = requireStore();

  if (payment.status === "failed" || payment.status === "reversed") {
    if (order.status === "failed") return order;
    return db.update<Order>(order._id, {
      set: { status: "failed", failureReason: payment.gateway_response ?? "Payment failed" },
    });
  }
  if (payment.status !== "success") return order;

  if (payment.amount !== Math.round(order.totalKes * 100) || payment.currency !== "KES") {
    console.error("Payment does not match order", order.reference);
    return db.update<Order>(order._id, {
      set: {
        status: "review",
        failureReason: `Paid ${payment.currency} ${payment.amount / 100}, expected KES ${order.totalKes}`,
      },
    });
  }

  const paidAt = payment.paid_at ?? new Date().toISOString();
  const hasProducts = order.lines.some((line) => line.kind === "product");
  const update = {
    status: "paid" as const,
    paidAt,
    ...(payment.receipt ? { receipt: payment.receipt } : {}),
    ...(hasProducts ? { fulfilment: "new" as const } : {}),
  };

  // Payment and book access are saved in one transaction: a buyer can never
  // end up marked as paid without also being given the book.
  const changes: Change[] = [{ update: order._id, set: update }];
  for (const line of order.lines) {
    if (line.kind !== "book") continue;
    const id = accessId(order.email, line.id);
    changes.push(
      {
        createIfNotExists: {
          _id: id,
          _type: "ebookAccess",
          book: { _type: "reference", _ref: line.id },
          bookTitle: line.title,
          buyerEmail: order.email,
          reference: order.reference,
          createdAt: paidAt,
          revoked: false,
        },
      },
      { update: id, set: { revoked: false } }
    );
  }
  await db.commit(changes);
  return { ...order, ...update };
}

const kes = (amount: number) => `KSh ${amount.toLocaleString("en-KE")}`;

const describe = (line: PricedLine) =>
  [`${line.quantity} × ${line.title}`, line.size, line.colour].filter(Boolean).join(", ") +
  ` (${kes(line.lineKes)})`;

/** `force` re-sends the buyer's email with a fresh link (dashboard button). */
export async function sendOrderEmails(order: Order, force = false): Promise<Order> {
  const sent: Partial<Order> = {};
  const books = order.lines.filter((line) => line.kind === "book");
  const products = order.lines.filter((line) => line.kind === "product");

  if (!order.buyerEmailedAt || force) {
    const issuedAt = force ? Date.now() : new Date(order.paidAt!).getTime();
    const openBook = books.length === 1 ? `&book=${encodeURIComponent(books[0].slug)}` : "";
    const library = `${SITE_URL}/api/library/enter?t=${signEmailLink(order.email, issuedAt)}${openBook}`;

    const donationText = [
      `We have received your gift of ${kes(order.totalKes)}.`,
      "It helps us reach more young people in schools, churches and communities.",
    ];
    const orderText = [
      `We have received your payment of ${kes(order.totalKes)}.`,
      order.lines.map(describe).join("\n"),
    ];
    if (books.length) {
      orderText.push(
        `Your copy is watermarked with your email (${order.email}) and is for you alone. Read it online with the button below, or install the Belt of Truth app to read it without internet.`,
        `This button works for 30 days. After that, open ${SITE_URL}/library and sign in with this email address at any time.`
      );
    }
    if (products.length) {
      orderText.push("We will contact you to arrange delivery of your Belt of Truth items.");
    }

    const isGift = order.kind === "donation";
    const delivered = await sendMail({
      to: order.email,
      idempotencyKey: `buyer-${order.reference}${force ? `-${issuedAt}` : ""}`,
      subject: isGift
        ? "Thank you for your gift"
        : books.length
          ? `Your book is ready: ${books.map((b) => b.title).join(", ")}`
          : `Order received: ${order.reference}`,
      heading: `Thank you, ${order.name.split(" ")[0]}!`,
      paragraphs: [...(isGift ? donationText : orderText), `Reference: ${order.reference}`],
      button: books.length ? { label: "Open my book", url: library } : undefined,
    });
    if (delivered) sent.buyerEmailedAt = new Date().toISOString();
  }

  const inbox = process.env.CONTACT_INBOX_EMAIL || (isDemo ? "admin@demo.local" : undefined);
  if (inbox && !order.adminEmailedAt && !force) {
    const to = order.delivery;
    const delivered = await sendMail({
      to: inbox,
      idempotencyKey: `admin-${order.reference}`,
      replyTo: order.email,
      subject: `${order.kind === "donation" ? "Donation" : "New order"}: ${kes(order.totalKes)}`,
      heading: `${SITE_NAME}: ${kes(order.totalKes)} received`,
      paragraphs: [
        `From ${order.name} (${order.email}${order.phone ? `, ${order.phone}` : ""})`,
        order.lines.map(describe).join("\n") || "Donation",
        ...(to ? [`Deliver to: ${to.address}, ${to.town}${to.notes ? `\nNotes: ${to.notes}` : ""}`] : []),
        `Reference: ${order.reference}`,
      ],
      button: { label: "Open dashboard", url: `${SITE_URL}/admin` },
    });
    if (delivered) sent.adminEmailedAt = new Date().toISOString();
  }

  return Object.keys(sent).length
    ? requireStore().update<Order>(order._id, { set: sent })
    : order;
}
