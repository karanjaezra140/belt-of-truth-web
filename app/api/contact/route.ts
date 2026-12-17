import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { sendMail } from "@/lib/email";
import { allowRequest, clientIp } from "@/lib/rate-limit";
import { PRIVATE, store } from "@/lib/store";
import { contactSchema } from "@/lib/validation/contact";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  // Honeypot: bots fill every field, real users never see this one.
  if (body?.company) return NextResponse.json({ ok: true });

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid submission", 400);
  }
  if (!(await allowRequest(`contact:${clientIp(request)}`, 6, 600))) {
    return fail("Too many messages. Please wait ten minutes and try again.", 429);
  }
  const { name, email, phone, interest, message } = parsed.data;

  // Saved first: the message must not be lost if the email fails.
  let saved = false;
  if (store) {
    try {
      await store.replace({
        _id: `${PRIVATE}contact.${randomUUID()}`,
        _type: "contactSubmission",
        name,
        email,
        ...(phone ? { phone } : {}),
        ...(interest ? { interest } : {}),
        message,
        submittedAt: new Date().toISOString(),
      });
      saved = true;
    } catch (error) {
      console.error("Failed to save contact submission:", error);
    }
  }

  const inbox = process.env.CONTACT_INBOX_EMAIL;
  const emailed = inbox
    ? await sendMail({
        to: inbox,
        replyTo: email,
        subject: `New message from ${name}`,
        heading: `New message from ${name}`,
        paragraphs: [
          `Email: ${email}${phone ? `\nPhone: ${phone}` : ""}${interest ? `\nInterested in: ${interest}` : ""}`,
          message,
        ],
      })
    : false;

  if (!saved && !emailed) {
    return fail("Could not send your message right now. Please try again later.", 503);
  }
  return NextResponse.json({ ok: true });
}
