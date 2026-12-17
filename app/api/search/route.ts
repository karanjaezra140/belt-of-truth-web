import { NextResponse } from "next/server";
import type { SearchDoc } from "@/lib/dsa/search-index";
import { FAQS } from "@/lib/site-config";
import { getBooks, getPrograms, getProducts, getTestimonies } from "@/lib/sanity/queries";

// The list the browser builds its search index from. Rebuilt every 5 minutes
// and served from cache the rest of the time.
export const revalidate = 300;

const PAGES: SearchDoc[] = [
  { title: "About us", text: "who we are core values founder vision mission", href: "/about", kind: "Page" },
  { title: "Our team", text: "leaders members founder co-founder chairman committee secretary treasurer IT brand marketing", href: "/team", kind: "Page" },
  { title: "Daily devotion", text: "scripture bible verse today prayer word", href: "/devotion", kind: "Page" },
  { title: "Notifications", text: "news notices announcements events latest", href: "/notices", kind: "Page" },
  { title: "Programs", text: "schools campus church community mentorship what we do", href: "/programs", kind: "Page" },
  { title: "Books and resources", text: `free resources ebook read ${FAQS.map((f) => f.question).join(" ")}`, href: "/resources", kind: "Page" },
  { title: "Shop", text: "merchandise products clothes branded buy", href: "/shop", kind: "Page" },
  { title: "Get the app", text: "install download android iphone offline reading", href: "/app", kind: "Page" },
  { title: "My library", text: "sign in read my books account login", href: "/library", kind: "Page" },
  { title: "Donate", text: "give support mpesa gift partner", href: "/donate", kind: "Page" },
  { title: "Contact", text: "message volunteer join partner help email whatsapp phone", href: "/contact", kind: "Page" },
  { title: "7-Day Truth Challenge", text: "habit daily streak", href: "/#challenge", kind: "Page" },
];

export async function GET() {
  const [books, products, stories, programs] = await Promise.all([
    getBooks(),
    getProducts(),
    getTestimonies(),
    getPrograms(),
  ]);
  const docs: SearchDoc[] = [
    ...PAGES,
    ...books.map((b) => ({ title: b.title, text: b.description ?? "", href: "/resources#books", kind: "Book" as const })),
    ...products.map((p) => ({
      title: p.title,
      text: [p.category, p.description, ...(p.colours ?? [])].join(" "),
      href: `/shop?item=${p.slug}`,
      kind: "Product" as const,
    })),
    ...stories.map((s) => ({ title: s.title, text: `${s.excerpt} ${s.authorName}`, href: `/blog/${s.slug}`, kind: "Story" as const })),
    ...programs.map((p) => ({ title: p.title, text: p.description, href: "/programs", kind: "Program" as const })),
  ];
  return NextResponse.json(docs);
}
