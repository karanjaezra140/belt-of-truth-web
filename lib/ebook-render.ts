import { createCanvas } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
// Looks unused, but without it Vercel leaves this file out of the deployment
// and pages of old-style PDFs cannot be drawn.
import "pdfjs-dist/legacy/build/pdf.worker.mjs";

// Rasterizes one page of a PDF to a plain PNG buffer. Called at most once
// per (book, page) ever — the result is cached as a Sanity image asset by
// the caller (see app/api/ebooks/[slug]/page/[n]/route.ts), so this is not
// on the hot path for repeat views.
//
// No custom canvas factory is passed to getDocument: pdfjs-dist's bundled
// Node build already auto-detects Node and uses its own @napi-rs/canvas
// -backed factory internally (confirmed by reading node_modules/pdfjs-dist
// /legacy/build/pdf.mjs directly — its NodeCanvasFactory literally
// `require("@napi-rs/canvas")`), which is what any internal sub-canvases
// (soft masks, pattern fills, etc.) will use. We only need to hand it a
// top-level canvas to render onto, created the same way.

const RENDER_SCALE = 2; // ~144dpi equivalent for crisp on-screen reading

export async function renderPdfPageToPng(
  pdfBytes: Uint8Array,
  pageNumber: number
): Promise<Buffer> {
  const doc = await getDocument({
    data: pdfBytes,
    disableWorker: true,
    isEvalSupported: false,
    useSystemFonts: true,
  } as unknown as Parameters<typeof getDocument>[0]).promise;

  if (pageNumber < 1 || pageNumber > doc.numPages) {
    throw new Error(`Page ${pageNumber} out of range (1-${doc.numPages})`);
  }

  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: RENDER_SCALE });
  const canvas = createCanvas(viewport.width, viewport.height);
  const context = canvas.getContext("2d");

  await page.render(
    { canvasContext: context, viewport } as unknown as Parameters<typeof page.render>[0]
  ).promise;

  return canvas.toBuffer("image/png");
}
