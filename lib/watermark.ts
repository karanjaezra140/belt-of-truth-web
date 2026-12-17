import path from "node:path";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import sharp from "sharp";
import { LruCache } from "@/lib/dsa/lru";
import { shared } from "@/lib/shared";

// The buyer's email is burned into the pixels, so any leaked photo or copy of a
// page identifies whose copy it was.
//
// The font travels with the website. Hosting servers often have none installed,
// and would draw empty boxes, or nothing, where the email should be.

const FONT = "Watermark";
const FONT_FILE = path.join(
  /* turbopackIgnore: true */ process.cwd(),
  "assets/fonts/LiberationSans-Bold.ttf"
);

/** A see-through picture holding only the marks. The same for every page of one size. */
function drawMarks(width: number, height: number, label: string): Buffer {
  const canvas = createCanvas(width, height);
  const pen = canvas.getContext("2d");
  const size = Math.max(16, Math.round(width / 46));
  pen.fillStyle = "#0b3d91";

  pen.save();
  pen.globalAlpha = 0.2;
  pen.font = `${size}px ${FONT}`;
  const stepX = pen.measureText(label).width + size * 4;
  const stepY = size * 9;
  pen.translate(width / 2, height / 2);
  pen.rotate((-28 * Math.PI) / 180);
  const reach = Math.hypot(width, height) / 2 + stepX;
  for (let y = -reach, row = 0; y < reach; y += stepY, row++) {
    for (let x = -reach - (row % 2) * (stepX / 2); x < reach; x += stepX) pen.fillText(label, x, y);
  }
  pen.restore();

  pen.globalAlpha = 0.7;
  pen.font = `${Math.round(size * 0.8)}px ${FONT}`;
  pen.textAlign = "center";
  pen.fillText(`Licensed to ${label}`, width / 2, height - size);
  return canvas.toBuffer("image/png");
}

let ready = false;

/** Throws unless real letters can be drawn, so an unmarked page is never sent. */
function requireLetters() {
  if (ready) return;
  if (!GlobalFonts.has(FONT)) GlobalFonts.registerFromPath(FONT_FILE, FONT);
  // Missing letters all look alike, so different words would give equal pictures.
  const [a, b, blank] = ["mmmm", "wwww", ""].map((word) => {
    const canvas = createCanvas(200, 40);
    const pen = canvas.getContext("2d");
    pen.font = `28px ${FONT}`;
    pen.fillText(word, 4, 30);
    return canvas.toBuffer("image/png");
  });
  if (!GlobalFonts.has(FONT) || a.equals(b) || a.equals(blank)) {
    throw new Error(`Watermark letters cannot be drawn (font file: ${FONT_FILE})`);
  }
  ready = true;
}

// Every page of a book has the same marks, so they are drawn once per reader.
const marks = shared(
  "watermarks",
  () => new LruCache<Buffer>({ maxSize: 16 * 1024 * 1024, ttlMs: 600_000, sizeOf: (b) => b.byteLength })
);

export async function stampPage(image: Buffer, label: string): Promise<Buffer> {
  requireLetters();
  const { width = 1200, height = 1600 } = await sharp(image).metadata();
  const key = `${width}x${height}:${label}`;
  let overlay = marks.get(key);
  if (!overlay) {
    overlay = drawMarks(width, height, label);
    marks.set(key, overlay);
  }
  return sharp(image)
    .composite([{ input: overlay }])
    .webp({ quality: 80, effort: 2 })
    .toBuffer();
}