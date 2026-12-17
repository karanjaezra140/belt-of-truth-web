// Safaricom Daraja client: M-Pesa straight to our own till or paybill.
// Docs: https://developer.safaricom.co.ke (M-Pesa Express, also called STK push)

const env = () => ({
  base:
    process.env.MPESA_ENV === "production"
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke",
  key: process.env.MPESA_CONSUMER_KEY,
  secret: process.env.MPESA_CONSUMER_SECRET,
  shortCode: process.env.MPESA_TILL_NUMBER,
  passkey: process.env.MPESA_PASSKEY,
  type: process.env.MPESA_TRANSACTION_TYPE || "CustomerBuyGoodsOnline",
});

export const isDarajaConfigured = () => {
  const { key, secret, shortCode, passkey } = env();
  return Boolean(key && secret && shortCode && passkey);
};
export const isDarajaLive = () => process.env.MPESA_ENV === "production";

/** "paid" and "failed" are final. "waiting" means ask again later. */
export type PushResult = { state: "paid" | "failed" | "waiting"; reason?: string };

type Reply = Record<string, unknown>;

/** Nairobi time as YYYYMMDDHHmmss, the form Safaricom asks for. */
export const darajaTime = (ms: number) =>
  new Date(ms + 3 * 3_600_000).toISOString().replace(/\D/g, "").slice(0, 14);

let token: { value: string; until: number } | null = null;

async function accessToken(): Promise<string> {
  if (token && token.until > Date.now()) return token.value;
  const { base, key, secret } = env();
  const response = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`M-Pesa sign-in failed (${response.status})`);
  const data = (await response.json()) as { access_token: string; expires_in?: string };
  // Renewed five minutes early, so it never runs out halfway through a payment.
  const seconds = Number(data.expires_in) || 3599;
  token = { value: data.access_token, until: Date.now() + (seconds - 300) * 1000 };
  return token.value;
}

async function call(path: string, body: Reply): Promise<Reply> {
  const { base, shortCode, passkey } = env();
  const time = darajaTime(Date.now());
  const response = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: shortCode,
      Password: Buffer.from(`${shortCode}${passkey}${time}`).toString("base64"),
      Timestamp: time,
      ...body,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(25_000),
  });
  return response.json();
}

/** Sends the PIN prompt. Throws when Safaricom does not answer at all. */
export async function sendPush(input: {
  phone: string; // +2547XXXXXXXX
  amountKes: number;
  callbackUrl: string;
}): Promise<{ requestId: string } | { error: string }> {
  const { shortCode, type } = env();
  const phone = input.phone.replace("+", "");
  const reply = await call("/mpesa/stkpush/v1/processrequest", {
    TransactionType: type,
    Amount: input.amountKes,
    PartyA: phone,
    PartyB: shortCode,
    PhoneNumber: phone,
    CallBackURL: input.callbackUrl,
    AccountReference: "BeltOfTruth", // 12 letters at most
    TransactionDesc: "BeltOfTruth",
  });
  return reply.ResponseCode === "0" && typeof reply.CheckoutRequestID === "string"
    ? { requestId: reply.CheckoutRequestID }
    : { error: String(reply.errorMessage ?? reply.ResponseDescription ?? "M-Pesa refused the request") };
}

/** Anything that is not a clear final answer counts as still waiting. */
export function readPushStatus(reply: Reply): PushResult {
  const code = String(reply.ResultCode ?? "");
  if (reply.ResponseCode !== "0" || code === "" || code === "4999") return { state: "waiting" };
  return code === "0"
    ? { state: "paid" }
    : { state: "failed", reason: String(reply.ResultDesc ?? "Payment failed") };
}

/** Asks Safaricom what happened to a prompt we sent. */
export async function checkPush(requestId: string): Promise<PushResult> {
  return readPushStatus(
    await call("/mpesa/stkpushquery/v1/query", { CheckoutRequestID: requestId })
  );
}

/** What Safaricom posts to our callback address when a prompt is finished. */
export type PushCallback = {
  requestId: string;
  paid: boolean;
  reason: string;
  amountKes?: number;
  receipt?: string;
};

export function readCallback(body: unknown): PushCallback | null {
  const data = (body as { Body?: { stkCallback?: Reply } } | null)?.Body?.stkCallback;
  if (typeof data?.CheckoutRequestID !== "string" || data.ResultCode === undefined) return null;
  const items = (data.CallbackMetadata as { Item?: { Name: string; Value?: unknown }[] })?.Item ?? [];
  const value = (name: string) => items.find((item) => item.Name === name)?.Value;
  const receipt = value("MpesaReceiptNumber");
  return {
    requestId: data.CheckoutRequestID,
    paid: Number(data.ResultCode) === 0,
    reason: String(data.ResultDesc ?? "Payment failed"),
    amountKes: value("Amount") === undefined ? undefined : Number(value("Amount")),
    receipt: receipt ? String(receipt) : undefined,
  };
}