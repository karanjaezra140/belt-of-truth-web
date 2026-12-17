import { isDarajaConfigured, isDarajaLive } from "@/lib/daraja";

// Server-side switches. Nothing here reaches the browser.

// Demo mode runs the full shop with sample items, simulated M-Pesa and emails
// written to .demo/outbox. It can never switch on in a production build.
export const isDemo = process.env.DEMO_MODE === "1" && process.env.NODE_ENV !== "production";

const DEMO_SECRET = "demo-only-secret-not-used-in-production";

function secret(name: "EBOOK_SESSION_SECRET" | "BOOK_ENCRYPTION_KEY"): string {
  const value = process.env[name];
  if (value) return value;
  if (isDemo) return DEMO_SECRET;
  throw new Error(`${name} is not configured`);
}

export const readerSecret = () => secret("EBOOK_SESSION_SECRET");
export const bookSecret = () => secret("BOOK_ENCRYPTION_KEY");

export const isBookEncryptionReady = isDemo || Boolean(process.env.BOOK_ENCRYPTION_KEY);

// Money is only accepted when it can also be recorded and delivered. Taking a
// payment we cannot honour is worse than showing "not available yet".
const canDeliver = Boolean(process.env.SANITY_API_TOKEN && process.env.EBOOK_SESSION_SECRET);

/** M-Pesa goes straight through Safaricom when its keys are set, otherwise through Paystack. */
export const usesDaraja = !isDemo && isDarajaConfigured();
/** Cards always need Paystack. */
export const isCardReady = isDemo || (canDeliver && Boolean(process.env.PAYSTACK_SECRET_KEY));
export const isCheckoutReady = isCardReady || (canDeliver && usesDaraja);
/** Safaricom's test system asks for a PIN but does not keep the money. */
export const isMpesaTestMode = usesDaraja && !isDarajaLive();
