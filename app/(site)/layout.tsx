import { FaWhatsapp } from "react-icons/fa";
import { Footer } from "@/components/Footer";
import { Interactions } from "@/components/Interactions";
import { Navbar } from "@/components/Navbar";
import { getNotices, getSiteSettings } from "@/lib/sanity/queries";

// Keeps the bell and footer fresh on every page, including ones with no
// changing content of their own.
export const revalidate = 60;

// Every public page gets the menu and footer. /studio, /admin and /library sit
// outside this group because each is its own full-screen app.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, notices] = await Promise.all([getSiteSettings(), getNotices()]);
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-gold-500 focus:px-4 focus:py-2 focus:font-bold"
      >
        Skip to content
      </a>
      <Interactions />
      <Navbar
        notices={notices.map(({ _id, title, emoji, publishedAt }) => ({
          id: _id,
          title,
          emoji: emoji || "📣",
          publishedAt,
        }))}
      />
      <main id="main" className="flex-1 overflow-x-clip">
        {children}
      </main>
      <Footer settings={settings} />
      {settings.whatsappNumber && (
        <a
          href={`https://wa.me/${settings.whatsappNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          className="group fixed bottom-5 right-5 z-40 flex h-14 items-center rounded-full bg-[#128C4B] px-3.5 text-white shadow-xl transition-transform hover:scale-105"
        >
          <FaWhatsapp className="shrink-0 text-[28px]" />
          <span className="max-w-0 overflow-hidden whitespace-nowrap font-bold transition-[max-width,padding] duration-300 group-hover:max-w-40 group-hover:px-2.5 group-focus-visible:max-w-40 group-focus-visible:px-2.5">
            Chat with us
          </span>
        </a>
      )}
    </>
  );
}
