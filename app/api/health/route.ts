import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Confirms on the real server that the buyer's email can be stamped on a page.
// stampPage() refuses to work unless real letters come out.
async function check() {
  const { default: sharp } = await import("sharp");
  const { stampPage } = await import("@/lib/watermark");
  const page = await sharp({
    create: { width: 1000, height: 1400, channels: 3, background: "#ffffff" },
  })
    .png()
    .toBuffer();
  return stampPage(page, "sample.reader@example.com");
}

// Runs once per server, so calling this address repeatedly costs nothing.
let result: Promise<{ picture?: Buffer; problem?: string }> | null = null;

/** Add ?picture to see a blank page with a sample watermark. */
export async function GET(request: Request) {
  result ??= check().then(
    (picture) => ({ picture }),
    (error) => {
      console.error("Health check failed:", error);
      return { problem: String(error).slice(0, 600) };
    }
  );
  const { picture, problem } = await result;
  if (picture && new URL(request.url).searchParams.has("picture")) {
    return new NextResponse(new Uint8Array(picture), { headers: { "Content-Type": "image/webp" } });
  }
  const showDetails = process.env.VERCEL_ENV === "preview";
  return NextResponse.json(
    { ok: !problem, ...(problem && showDetails ? { problem } : {}) },
    { status: problem ? 503 : 200, headers: { "Cache-Control": "no-store" } }
  );
}