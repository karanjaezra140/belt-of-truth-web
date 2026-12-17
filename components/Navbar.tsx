"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { HiMenu, HiOutlineBookOpen, HiX } from "react-icons/hi";
import { CartButton } from "@/components/cart/CartDrawer";
import { NoticeBell, type BellNotice } from "@/components/NoticeBell";
import { SearchButton } from "@/components/SearchDialog";
import { Button } from "@/components/ui/Button";
import { NAV_LINKS } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const iconButton =
  "relative flex h-11 w-10 items-center justify-center rounded-full text-2xl text-navy-950 transition-colors hover:bg-navy-800 hover:text-white sm:w-11";

export function Navbar({ notices }: { notices: BellNotice[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-navy-800/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 md:px-6">
        <Link href="/" className="shrink-0" onClick={() => setOpen(false)}>
          <Image
            src="/images/logo-navbar.png"
            alt="Belt of Truth Mentorship home"
            width={220}
            height={120}
            className="h-10 w-auto object-contain min-[380px]:h-12 md:h-14"
            priority
          />
        </Link>

        <nav
          aria-label="Main"
          className={cn(
            "absolute inset-x-0 top-full flex-col border-t border-navy-800/10 bg-white px-4 pb-5 pt-2 shadow-xl xl:static xl:flex xl:flex-row xl:items-center xl:border-0 xl:bg-transparent xl:p-0 xl:shadow-none",
            open ? "flex" : "hidden"
          )}
        >
          {NAV_LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={cn(
                  "group relative px-3 py-3 text-sm font-semibold uppercase tracking-wide transition-colors hover:text-navy-800 2xl:px-4",
                  active ? "text-navy-800" : "text-gray-800"
                )}
              >
                {link.label}
                <span
                  className={cn(
                    "absolute inset-x-3 bottom-1.5 h-[3px] origin-left bg-gold-500 transition-transform duration-300 group-hover:scale-x-100 2xl:inset-x-4",
                    active ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </Link>
            );
          })}
          <Button href="/donate" onClick={() => setOpen(false)} className="mt-3 sm:hidden">
            Donate
          </Button>
        </nav>

        <div className="flex shrink-0 items-center gap-0.5">
          <SearchButton className={iconButton} />
          <NoticeBell notices={notices} className={iconButton} />
          <Link href="/library" aria-label="My library" title="My library" className={iconButton}>
            <HiOutlineBookOpen />
          </Link>
          <CartButton className={iconButton} />
          <Button href="/donate" className="ml-2 hidden px-6 py-3 sm:inline-flex">
            Donate
          </Button>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className={cn(iconButton, "xl:hidden")}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <HiX /> : <HiMenu />}
          </button>
        </div>
      </div>
    </header>
  );
}
