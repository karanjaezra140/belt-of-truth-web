import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export function hmacHex(secret: string, input: string): string {
  return createHmac("sha256", secret).update(input).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

// ── Signed tokens ────────────────────────────────────────────────────────
// `purpose` is part of the signature, so a token issued for one job (an email
// link) can never be replayed as another (a login session).

export function signToken(
  secret: string,
  purpose: string,
  payload: Record<string, unknown> & { exp: number }
): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", secret).update(`${purpose}.${body}`).digest("base64url");
  return `${body}.${signature}`;
}

export function verifyToken<T extends { exp: number }>(
  secret: string,
  purpose: string,
  token: string | null | undefined
): T | null {
  const [body, signature] = (token ?? "").split(".");
  if (!body || !signature) return null;
  const expected = createHmac("sha256", secret).update(`${purpose}.${body}`).digest("base64url");
  if (!safeEqual(signature, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
    return typeof payload.exp === "number" && payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

// ── Book page encryption (AES-256-GCM) ───────────────────────────────────
// Layout: 12-byte IV | 16-byte auth tag | ciphertext. `context` (book + page)
// is authenticated, so stored pages cannot be swapped with one another.

function bookKey(secret: string): Buffer {
  return Buffer.from(hkdfSync("sha256", secret, "belt-of-truth", "book-pages-v1", 32));
}

export function encryptBytes(secret: string, context: string, plain: Uint8Array): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", bookKey(secret), iv);
  cipher.setAAD(Buffer.from(context));
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]);
}

export function decryptBytes(secret: string, context: string, sealed: Uint8Array): Buffer {
  const data = Buffer.from(sealed);
  const decipher = createDecipheriv("aes-256-gcm", bookKey(secret), data.subarray(0, 12));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
}
