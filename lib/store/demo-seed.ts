import type { NewDoc } from "./types";

// Clearly-labelled sample items so the shop can be tried before real products
// are photographed. Only ever loaded by `npm run demo`.

function art(label: string, shape: string): { url: string } {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#e9eef8"/><g fill="#0b3d91">${shape}</g><text x="300" y="330" font-family="Georgia,serif" font-size="28" font-weight="700" fill="#d4af37" text-anchor="middle">Belt of Truth</text><text x="300" y="565" font-family="Arial" font-size="22" fill="#5b6b86" text-anchor="middle">SAMPLE: ${label}</text></svg>`;
  return { url: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}` };
}

const TEE = `<path d="M210 130 L120 190 L160 270 L195 250 L195 490 L405 490 L405 250 L440 270 L480 190 L390 130 Q300 190 210 130Z"/>`;
const HOODIE = `<path d="M220 140 Q300 70 380 140 L470 190 L500 440 L440 450 L420 290 L420 490 L180 490 L180 290 L160 450 L100 440 L130 190Z"/>`;
const CAP = `<path d="M150 370 Q150 210 300 210 Q450 210 450 370 Q300 330 150 370Z"/><path d="M430 365 Q540 370 550 410 Q460 400 420 385Z"/>`;
const BAND = `<rect x="110" y="285" width="380" height="70" rx="35"/>`;

function product(
  id: string,
  title: string,
  category: string,
  priceKes: number,
  image: { url: string },
  extra: Record<string, unknown> = {}
): NewDoc {
  return {
    _id: `demo-${id}`,
    _type: "product",
    title,
    slug: id,
    category,
    priceKes,
    images: [image],
    description: "Sample item shown in demo mode only. Replace it with your real product.",
    inStock: true,
    ...extra,
  };
}

export const demoSeed: NewDoc[] = [
  {
    _id: "demo-book",
    _type: "book",
    title: "Sample Book",
    slug: "sample-book",
    description: "An eight-page sample used to try buying, reading and offline saving.",
    priceKes: 500,
    ebookPageCount: 8,
    protectedAt: "2026-01-01T00:00:00.000Z",
  },
  product("sample-tee", "Sample T-Shirt", "T-Shirts", 1200, art("T-Shirt", TEE), {
    sizes: ["S", "M", "L", "XL"],
    colours: ["Navy", "White"],
  }),
  product("sample-hoodie", "Sample Hoodie", "Hoodies", 2800, art("Hoodie", HOODIE), {
    sizes: ["M", "L", "XL"],
  }),
  product("sample-cap", "Sample Cap", "Caps", 900, art("Cap", CAP)),
  product("sample-wristband", "Sample Wristband", "Accessories", 150, art("Wristband", BAND), {
    inStock: false,
  }),
];
