"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HiArrowLeft, HiChevronLeft, HiChevronRight, HiMoon, HiSun, HiZoomIn, HiZoomOut } from "react-icons/hi";
import { SingleFlight } from "@/lib/dsa/single-flight";
import { pageUrl, readSavedPage, type LibraryBook } from "@/lib/offline";
import { cn } from "@/lib/utils";

type Props = { book: LibraryBook; saved: boolean; onClose: () => void };

const KEEP_AROUND = 3; // pages kept in memory either side of the current one
const ZOOMS = [1, 1.5, 2, 2.5];

const recall = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const remember = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private browsing: reading still works, the place is just not remembered.
  }
};

async function loadPage(book: LibraryBook, page: number, saved: boolean): Promise<Blob> {
  if (saved) {
    const local = await readSavedPage(book.id, page).catch(() => null);
    if (local) return local;
  }
  let response: Response;
  try {
    response = await fetch(pageUrl(book.slug, page));
  } catch {
    throw new Error("You are offline, and this page is not saved in the app.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? "This page could not be loaded.");
  }
  return response.blob();
}

export function Reader({ book, saved, onClose }: Props) {
  const placeKey = `bt-place-${book.id}`;
  const clamp = useCallback(
    (n: number) => Math.min(book.pages, Math.max(1, Math.round(n) || 1)),
    [book.pages]
  );
  const [page, setPage] = useState(() => clamp(Number(recall(placeKey))));
  const [night, setNight] = useState(() => recall("bt-night") === "1");
  const [zoom, setZoom] = useState(0);
  const [urls, setUrls] = useState<ReadonlyMap<number, string>>(new Map());
  const [failure, setFailure] = useState<{ page: number; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const cache = useRef(new Map<number, string>());
  const flight = useRef(new SingleFlight<void>());
  const pageRef = useRef(page);
  const alive = useRef(true);
  const scroller = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback((to: number) => setPage(clamp(to)), [clamp]);

  // Load this page first, then its neighbours, and release pages far away.
  useEffect(() => {
    pageRef.current = page;
    remember(placeKey, String(page));
    scroller.current?.scrollTo({ top: 0, left: 0 });

    for (const [n, url] of cache.current) {
      if (Math.abs(n - page) > KEEP_AROUND) {
        URL.revokeObjectURL(url);
        cache.current.delete(n);
      }
    }

    const load = (n: number) =>
      flight.current.run(String(n), async () => {
        if (n < 1 || n > book.pages || cache.current.has(n)) return;
        try {
          const blob = await loadPage(book, n, saved);
          if (!alive.current || Math.abs(n - pageRef.current) > KEEP_AROUND) return;
          cache.current.set(n, URL.createObjectURL(blob));
          setUrls(new Map(cache.current));
          setFailure((f) => (f?.page === n ? null : f));
        } catch (error) {
          if (alive.current) setFailure({ page: n, message: (error as Error).message });
        }
      });

    void load(page).then(() => {
      if (pageRef.current !== page) return;
      void load(page + 1).then(() => void load(page + 2));
      void load(page - 1);
    });
  }, [page, book, saved, placeKey, attempt]);

  useEffect(() => {
    alive.current = true;
    const held = cache.current;
    return () => {
      alive.current = false;
      held.forEach((url) => URL.revokeObjectURL(url));
      held.clear();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The page slider handles its own arrow keys.
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "ArrowRight" || event.key === "PageDown") go(pageRef.current + 1);
      else if (event.key === "ArrowLeft" || event.key === "PageUp") go(pageRef.current - 1);
      else if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  const url = urls.get(page);
  const error = !url && failure?.page === page ? failure.message : null;
  const iconButton =
    "flex h-11 w-11 items-center justify-center rounded-full text-2xl transition-colors hover:bg-white/15 disabled:opacity-35";

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex flex-col print:hidden",
        night ? "bg-black" : "bg-navy-950"
      )}
      onContextMenu={(event) => event.preventDefault()}
    >
      <header className="flex items-center gap-2 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-white">
        <button type="button" onClick={onClose} aria-label="Back to library" className={iconButton}>
          <HiArrowLeft />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{book.title}</h1>
        <button type="button" aria-label="Zoom out" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)} className={iconButton}>
          <HiZoomOut />
        </button>
        <button type="button" aria-label="Zoom in" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)} className={iconButton}>
          <HiZoomIn />
        </button>
        <button
          type="button"
          aria-label={night ? "Day reading" : "Night reading"}
          onClick={() => {
            setNight(!night);
            remember("bt-night", night ? "0" : "1");
          }}
          className={iconButton}
        >
          {night ? <HiSun /> : <HiMoon />}
        </button>
      </header>

      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-auto"
        onTouchStart={(event) => {
          touch.current =
            event.touches.length === 1
              ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
              : null;
        }}
        onTouchEnd={(event) => {
          const start = touch.current;
          touch.current = null;
          if (!start || zoom > 0) return; // when zoomed in, dragging moves the page
          const dx = event.changedTouches[0].clientX - start.x;
          const dy = event.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(page + (dx < 0 ? 1 : -1));
        }}
      >
        {url ? (
          // Pages are private, so they cannot go through the public image optimiser.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={page}
            src={url}
            alt={`Page ${page} of ${book.title}`}
            draggable={false}
            style={{ height: `${ZOOMS[zoom] * 100}%` }}
            className={cn(
              "mx-auto max-w-none select-none object-contain [-webkit-touch-callout:none]",
              zoom === 0 && "w-full",
              night && "[filter:invert(0.9)_hue-rotate(180deg)]"
            )}
          />
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center text-white">
            <p className="max-w-sm text-lg">{error}</p>
            <button
              type="button"
              onClick={() => {
                setFailure(null);
                setAttempt((n) => n + 1);
              }}
              className="notch-sm mt-6 bg-gold-500 px-6 py-3 font-bold text-navy-950 hover:bg-gold-400"
            >
              Try again
            </button>
          </div>
        ) : (
          <div role="status" className="flex h-full items-center justify-center text-white/80">
            <span className="animate-pulse">Opening page {page}</span>
          </div>
        )}
      </div>

      <footer className="flex items-center gap-3 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 text-white">
        <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => go(page - 1)} className={iconButton}>
          <HiChevronLeft />
        </button>
        <input
          type="range"
          aria-label="Page"
          min={1}
          max={book.pages}
          value={page}
          onChange={(event) => go(Number(event.target.value))}
          className="h-2 min-w-0 flex-1 cursor-pointer accent-[var(--color-gold-500)]"
        />
        <span className="min-w-16 text-center text-sm font-semibold tabular-nums">
          {page} / {book.pages}
        </span>
        <button type="button" aria-label="Next page" disabled={page >= book.pages} onClick={() => go(page + 1)} className={iconButton}>
          <HiChevronRight />
        </button>
      </footer>
    </div>
  );
}
