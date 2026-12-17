import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Confirms that the parts which differ between computers work on this server:
// the watermark (sharp) and the drawing of PDF pages (canvas).
async function check() {
  const { default: sharp } = await import("sharp");
  const { watermarkPng } = await import("@/lib/ebook-render");
  const { createCanvas } = await import("@napi-rs/canvas");
  const page = createCanvas(400, 400).toBuffer("image/png");
  const stamped = await watermarkPng(page, "health@example.com");
  const { width } = await sharp(stamped).metadata();
  if (width !== 400) throw new Error("Unexpected picture size");
}

// Runs once per server, so calling this address repeatedly costs nothing.
let result: Promise<string | null> | null = null;

export async function GET() {
  result ??= check().then(
    () => null,
    (error) => {
      console.error("Health check failed:", error);
      return String(error).slice(0, 600);
    }
  );
  const problem = await result;
  const showDetails = process.env.VERCEL_ENV === "preview";
  return NextResponse.json(
    { ok: !problem, ...(problem && showDetails ? { problem } : {}) },
    { status: problem ? 503 : 200, headers: { "Cache-Control": "no-store" } }
  );
}