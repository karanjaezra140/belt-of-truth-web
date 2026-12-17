import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Resend } from "resend";
import { isDemo } from "@/lib/config";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";

type Mail = {
  to: string;
  subject: string;
  heading: string;
  /** Plain text paragraphs; escaped before being placed in HTML. */
  paragraphs: string[];
  button?: { label: string; url: string };
  code?: string;
  replyTo?: string;
  /** The same key is only ever delivered once, so retries are safe. */
  idempotencyKey?: string;
};

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function render(mail: Mail): { html: string; text: string } {
  const paragraphs = mail.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px;line-height:1.6">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`
    )
    .join("");
  const code = mail.code
    ? `<p style="font:700 32px monospace;letter-spacing:8px;color:#0b3d91;margin:8px 0 20px">${escapeHtml(mail.code)}</p>`
    : "";
  const button = mail.button
    ? `<p style="margin:22px 0"><a href="${escapeHtml(mail.button.url)}" style="background:#d4af37;color:#050e1f;padding:13px 26px;border-radius:0 22px 22px 22px;font-weight:700;text-decoration:none">${escapeHtml(mail.button.label)}</a></p>`
    : "";
  return {
    html: `<div style="background:#f4f6fb;padding:28px 12px;font-family:Arial,sans-serif;color:#1f2937"><div style="max-width:560px;margin:auto;background:#fff;border-radius:0 32px 0 32px;overflow:hidden"><div style="background:#0b3d91;color:#fff;padding:18px 28px;font-weight:700">${SITE_NAME}</div><div style="padding:28px;font-size:15px"><h1 style="font:700 22px Georgia,serif;color:#0b3d91;margin:0 0 16px">${escapeHtml(mail.heading)}</h1>${paragraphs}${code}${button}</div><div style="padding:14px 28px;font-size:12px;color:#6b7280;border-top:1px solid #eef0f5">${escapeHtml(SITE_URL)}</div></div></div>`,
    text: [
      mail.heading,
      ...mail.paragraphs,
      mail.code,
      mail.button && `${mail.button.label}: ${mail.button.url}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}

export const isEmailReady = isDemo || Boolean(process.env.RESEND_API_KEY);

/** Returns false (and logs) instead of throwing, so email never breaks a payment. */
export async function sendMail(mail: Mail): Promise<boolean> {
  const { html, text } = render(mail);

  if (isDemo) {
    const folder = path.join(/* turbopackIgnore: true */ process.cwd(), ".demo", "outbox");
    await mkdir(folder, { recursive: true });
    const name = `${Date.now()}-${mail.subject.replace(/[^a-z0-9]+/gi, "-").slice(0, 60)}`;
    await writeFile(path.join(folder, `${name}.html`), html);
    await writeFile(path.join(folder, `${name}.txt`), `To: ${mail.to}\n\n${text}`);
    return true;
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error(`Email not sent (RESEND_API_KEY missing): ${mail.subject}`);
    return false;
  }

  try {
    const { error } = await new Resend(apiKey).emails.send(
      {
        from: process.env.CONTACT_FROM_EMAIL || `${SITE_NAME} <onboarding@resend.dev>`,
        to: mail.to,
        subject: mail.subject,
        html,
        text,
        replyTo: mail.replyTo || process.env.CONTACT_INBOX_EMAIL || undefined,
      },
      mail.idempotencyKey ? { idempotencyKey: mail.idempotencyKey } : undefined
    );
    if (error) console.error(`Email failed: ${mail.subject}`, error);
    return !error;
  } catch (error) {
    console.error(`Email failed: ${mail.subject}`, error);
    return false;
  }
}
