import { randomInt } from "node:crypto";
import { after, NextResponse } from "next/server";
import { z } from "zod";
import { fail } from "@/lib/api";
import { readerSecret } from "@/lib/config";
import { hmacHex, safeEqual, sha256 } from "@/lib/crypto";
import { isEmailReady, sendMail } from "@/lib/email";
import { allowRequest, clientIp } from "@/lib/rate-limit";
import { getAccess, normalizeEmail, setReaderCookie } from "@/lib/reader";
import { getCatalogue, isReadable } from "@/lib/sanity/queries";
import { PRIVATE, requireStore, store } from "@/lib/store";

// Sign in to the Library with a 6-digit code sent by email. No passwords to
// forget, and it works inside the installed app.

const CODE_MS = 10 * 60 * 1000;
const MAX_TRIES = 5;

type CodeRecord = { _id: string; _type: "loginCode"; hash: string; exp: number; tries: number };

const emailSchema = z.string().trim().pipe(z.email());
const codeId = (email: string) => `${PRIVATE}code.${sha256(email).slice(0, 40)}`;
const codeHash = (email: string, code: string) => hmacHex(readerSecret(), `${email}|${code}`);

/** Step 1: send a code. The answer never reveals whether the email has bought a book. */
export async function POST(request: Request) {
  if (!store || !isEmailReady) return fail("Sign-in is not switched on yet.", 503);
  const body = await request.json().catch(() => null);
  const parsed = emailSchema.safeParse(body?.email);
  if (!parsed.success) return fail("Please enter a valid email address.", 400);
  const email = normalizeEmail(parsed.data);

  const allowed =
    (await allowRequest(`code-ip:${clientIp(request)}`, 20, 600)) &&
    (await allowRequest(`code-email:${email}`, 4, 600));
  if (!allowed) return fail("Too many codes requested. Please wait ten minutes.", 429);

  // Runs after the reply, so response time gives nothing away either.
  after(async () => {
    try {
      const books = (await getCatalogue()).books.filter(isReadable);
      if ((await getAccess({ email }, books.map((book) => book._id))).size === 0) return;
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      const record: CodeRecord = {
        _id: codeId(email),
        _type: "loginCode",
        hash: codeHash(email, code),
        exp: Date.now() + CODE_MS,
        tries: 0,
      };
      await requireStore().replace(record);
      await sendMail({
        to: email,
        subject: `${code} is your Belt of Truth code`,
        heading: "Your sign-in code",
        paragraphs: [
          "Type this code in the Library to open your books. It works for 10 minutes.",
          "If you did not ask for it, you can ignore this email.",
        ],
        code,
      });
    } catch (error) {
      console.error("Could not send sign-in code:", error);
    }
  });

  return NextResponse.json({ ok: true });
}

/** Step 2: check the code and sign in. */
export async function PUT(request: Request) {
  if (!store) return fail("Sign-in is not switched on yet.", 503);
  const body = await request.json().catch(() => null);
  const parsed = emailSchema.safeParse(body?.email);
  const code = String(body?.code ?? "").replace(/\D/g, "");
  const wrong = "That code is not right, or it has expired.";
  if (!parsed.success || code.length !== 6) return fail(wrong, 400);
  const email = normalizeEmail(parsed.data);

  if (!(await allowRequest(`verify-ip:${clientIp(request)}`, 40, 600))) {
    return fail("Too many attempts. Please wait ten minutes.", 429);
  }

  const db = requireStore();
  const id = codeId(email);
  if (!(await db.get<CodeRecord>(id))) return fail(wrong, 400);
  // Counted before comparing, so parallel guesses cannot beat the limit.
  const record = await db.update<CodeRecord>(id, { inc: { tries: 1 } });
  if (record.tries > MAX_TRIES || record.exp < Date.now()) return fail(wrong, 400);
  if (!safeEqual(record.hash, codeHash(email, code))) return fail(wrong, 400);

  await db.remove(id);
  const response = NextResponse.json({ ok: true });
  setReaderCookie(response, email);
  return response;
}
