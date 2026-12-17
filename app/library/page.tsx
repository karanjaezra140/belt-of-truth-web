import type { Metadata } from "next";
import { Library } from "@/components/library/Library";

export const metadata: Metadata = { title: "My Library", robots: { index: false } };

// The page itself is the same for everyone, so the app can keep a copy and
// open without internet. What you own is loaded afterwards.
export const dynamic = "force-static";

export default function LibraryPage() {
  return <Library />;
}
