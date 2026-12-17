// Paystack client. Docs: https://paystack.com/docs/payments/payment-channels/

const BASE_URL = "https://api.paystack.co";

type Reply<T> = { status: boolean; message: string; data?: T };

export type Transaction = {
  status: string; // success | failed | abandoned | ongoing | pending | reversed …
  reference: string;
  amount: number; // KES cents
  currency: string;
  paid_at: string | null;
  gateway_response?: string;
  /** M-Pesa's own receipt number, when known. */
  receipt?: string;
};

async function call<T>(path: string, body?: unknown): Promise<Reply<T>> {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not configured");
  const response = await fetch(`${BASE_URL}${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(25_000),
  });
  return response.json();
}

type Payment = { email: string; amountKes: number; reference: string };

const toCents = (kes: number) => String(Math.round(kes * 100));

/** Sends the M-Pesa PIN prompt (STK push) straight to the customer's phone. */
export function chargeMpesa(payment: Payment & { phone: string }) {
  return call<{ status: string; display_text?: string }>("/charge", {
    email: payment.email,
    amount: toCents(payment.amountKes),
    currency: "KES",
    reference: payment.reference,
    mobile_money: { phone: payment.phone, provider: "mpesa" },
  });
}

/** Starts a Paystack-hosted page for card payments. */
export function startHostedPayment(payment: Payment & { callbackUrl: string }) {
  return call<{ authorization_url: string }>("/transaction/initialize", {
    email: payment.email,
    amount: toCents(payment.amountKes),
    currency: "KES",
    reference: payment.reference,
    callback_url: payment.callbackUrl,
  });
}

export function verifyTransaction(reference: string) {
  return call<Transaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}
