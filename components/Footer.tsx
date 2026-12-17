import Image from "next/image";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import { SocialLinks } from "@/components/SocialLinks";
import { Button } from "@/components/ui/Button";
import type { SiteSettings } from "@/lib/sanity/types";
import { NAV_LINKS, SITE_NAME } from "@/lib/site-config";

const MORE_LINKS = [
  { href: "/notices", label: "Notifications" },
  { href: "/library", label: "My library" },
  { href: "/app", label: "Get the app" },
  { href: "/donate", label: "Donate" },
  { href: "/#challenge", label: "7-Day Challenge" },
];

const linkClass =
  "w-fit bg-gradient-to-r from-gold-500 to-gold-500 bg-[length:0_2px] bg-left-bottom bg-no-repeat pb-0.5 text-gray-300 transition-[background-size,color] duration-300 hover:bg-[length:100%_2px] hover:text-white";

export function Footer({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="mt-auto bg-navy-950 px-5 pb-8 pt-16 text-gray-300 md:px-8">
      <div className="mx-auto grid max-w-7xl gap-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_0.8fr_0.8fr]">
        <div>
          <Image
            src="/images/logo-navbar.png"
            alt={`${SITE_NAME} logo`}
            width={220}
            height={120}
            className="notch-sm h-16 w-auto bg-white object-contain px-3 py-1.5"
          />
          <p className="mt-5 max-w-xs leading-relaxed">
            Equipping a generation with truth, through mentorship in schools, churches and
            communities across Kenya.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold text-white">Do you have questions?</h2>
          <p className="mt-3 leading-relaxed">We would love to hear from you.</p>
          {settings.contactEmail && (
            <a href={`mailto:${settings.contactEmail}`} className={`${linkClass} mt-3 block`}>
              {settings.contactEmail}
            </a>
          )}
          {settings.whatsappNumber && (
            <a
              href={`https://wa.me/${settings.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${linkClass} mt-3 flex items-center gap-2`}
            >
              <FaWhatsapp /> {settings.whatsappNumber.replace(/^(\d{3})(\d{3})(\d+)$/, "+$1 $2 $3")}
            </a>
          )}
          <Button href="/contact" className="mt-5">
            Ask a question
          </Button>
        </div>

        <FooterLinks title="Quick links" links={NAV_LINKS} />
        <div>
          <FooterLinks title="More" links={MORE_LINKS} />
          <SocialLinks whatsappNumber={settings.whatsappNumber} className="mt-6" />
        </div>
      </div>
      <p className="mx-auto mt-14 max-w-7xl border-t border-white/10 pt-6 text-sm text-gray-400">
        © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
      </p>
    </footer>
  );
}

function FooterLinks({
  title,
  links,
}: {
  title: string;
  links: readonly { href: string; label: string }[];
}) {
  return (
    <nav aria-label={title}>
      <h2 className="mb-3 font-display text-xl font-bold text-white">{title}</h2>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={linkClass}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
