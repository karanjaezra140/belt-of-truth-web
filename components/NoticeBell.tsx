"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HiOutlineBell } from "react-icons/hi";
import { fullDate } from "@/lib/dates";

export type BellNotice = { id: string; title: string; emoji: string; publishedAt: string };

// The newest notification this visitor has seen, remembered on their device.
const KEY = "bt-notices-seen-v1";
const listeners = new Set<() => void>();
let seenWithoutStorage = "";

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
const readSeen = () => {
  try {
    return localStorage.getItem(KEY) ?? seenWithoutStorage;
  } catch {
    return seenWithoutStorage;
  }
};
function markSeen(date: string) {
  seenWithoutStorage = date;
  try {
    localStorage.setItem(KEY, date);
  } catch {
    // Private browsing: remembered until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

/** Expects notices newest first. */
export function NoticeBell({ notices, className }: { notices: BellNotice[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // null on the server, so no badge flashes for someone who has seen them all.
  const seen = useSyncExternalStore<string | null>(subscribe, readSeen, () => null);
  const unread =
    seen === null
      ? 0
      : notices.filter((n) => !seen || Date.parse(n.publishedAt) > Date.parse(seen)).length;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (!open && notices[0]) markSeen(notices[0].publishedAt);
    setOpen(!open);
  }

  return (
    <div ref={root} className="sm:relative">
      <button
        ref={button}
        type="button"
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        title="Notifications"
        aria-expanded={open}
        onClick={toggle}
        className={className}
      >
        <HiOutlineBell />
        {unread > 0 && (
          <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-xs font-bold text-navy-950">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="notch-sm absolute inset-x-4 top-full z-10 mt-2 animate-pop overflow-hidden border border-gray-200 bg-white shadow-2xl sm:inset-x-auto sm:right-0 sm:w-96">
          <h2 className="border-b border-gray-200 px-5 py-4 font-display text-lg font-bold text-navy-950">
            Notifications
          </h2>
          {notices.length === 0 ? (
            <p className="px-5 py-6 text-gray-700">Nothing new right now.</p>
          ) : (
            <>
              <ul className="max-h-[60svh] overflow-y-auto">
                {notices.slice(0, 5).map((notice) => (
                  <li key={notice.id}>
                    <Link
                      href={`/notices#${notice.id}`}
                      onClick={() => setOpen(false)}
                      className="flex gap-3 px-5 py-3.5 transition-colors hover:bg-gold-500/15"
                    >
                      <span aria-hidden className="text-2xl">
                        {notice.emoji}
                      </span>
                      <span>
                        <span className="block font-bold leading-snug text-navy-950">{notice.title}</span>
                        <span className="text-sm text-gray-600">{fullDate(notice.publishedAt)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href="/notices"
                onClick={() => setOpen(false)}
                className="block border-t border-gray-200 px-5 py-3.5 text-center font-bold text-navy-800 hover:bg-navy-800 hover:text-white"
              >
                See all
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}