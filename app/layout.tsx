import type { Metadata, Viewport } from "next";
import { Barlow, PT_Serif } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";
import "./globals.css";

const ptSerif = PT_Serif({
  variable: "--font-pt-serif",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const title = `${SITE_NAME} | Raising a Generation Rooted in Truth`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  manifest: "/manifest.json",
  title: { default: title, template: `%s | ${SITE_NAME}` },
  description:
    "Belt of Truth Mentorship helps young people across Kenya overcome destructive habits and live purposeful, Christ-centred lives through mentorship, programs and books.",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title,
    description:
      "Helping young people across Kenya overcome destructive habits, find their voice, and live purpose-driven lives.",
    images: ["/images/school_visit.jpeg"],
  },
  appleWebApp: { capable: true, title: "Belt of Truth", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#0b3d91", viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${ptSerif.variable} ${barlow.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
