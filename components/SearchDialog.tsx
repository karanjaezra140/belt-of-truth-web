"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { HiOutlineSearch, HiX } from "react-icons/hi";
import { SearchIndex, type SearchDoc } from "@/lib/dsa/search-index";
import { api, cn } from "@/lib/utils";

const SUGGESTIONS = ["Books", "Hoodie", "Mentorship", "Donate", "Offline app"];

export function SearchButton({ className }: { className?: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const results = useMemo(() => index?.search(query) ?? [], [index, query]);

  function open() {
    dialog.current?.showModal();
    // Downloaded on first use only; after that every search is instant.
    if (!index) {
      api<SearchDoc[]>("/api/search")
        .then((docs) => setIndex(new SearchIndex(docs)))
        .catch(() => setIndex(new SearchIndex([])));
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("site-search-button")?.click();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function go(doc: SearchDoc | undefined) {
    if (!doc) return;
    dialog.current?.close();
    setQuery("");
    router.push(doc.href);
  }

  function change(value: string) {
    setQuery(value);
    setSelected(0);
  }

  return (
    <>
      <button
        id="site-search-button"
        type="button"
        onClick={open}
        aria-label="Search"
        title="Search (Ctrl+K)"
        className={className}
      >
        <HiOutlineSearch />
      </button>
      <dialog
        ref={dialog}
        aria-label="Search the site"
        onClick={(event) => event.target === dialog.current && dialog.current?.close()}
        className="notch mx-auto mt-[10vh] w-[min(640px,92vw)] bg-white p-0 text-left normal-case shadow-2xl open:animate-pop"
      >
        <div className="p-5 md:p-7">
          <div className="flex items-center gap-3 border-b-2 border-navy-800 pb-3">
            <HiOutlineSearch className="shrink-0 text-2xl text-navy-800" />
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(event) => change(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  const step = event.key === "ArrowDown" ? 1 : -1;
                  setSelected((i) => Math.max(0, Math.min(results.length - 1, i + step)));
                } else if (event.key === "Enter") {
                  go(results[selected]);
                }
              }}
              placeholder="Search books, products, stories…"
              aria-label="Search"
              className="w-full bg-transparent text-lg text-navy-950 outline-none placeholder:text-gray-500"
            />
            <button type="button" aria-label="Close search" onClick={() => dialog.current?.close()}>
              <HiX className="text-2xl text-gray-600 hover:text-navy-800" />
            </button>
          </div>

          {query.trim().length < 2 ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {SUGGESTIONS.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => change(word)}
                  className="tab-shape bg-navy-800/10 px-4 py-2 text-sm font-semibold text-navy-800 transition-colors hover:bg-gold-500 hover:text-navy-950"
                >
                  {word}
                </button>
              ))}
            </div>
          ) : results.length > 0 ? (
            <ul className="mt-3 max-h-[50vh] overflow-y-auto">
              {results.map((doc, i) => (
                <li key={`${doc.kind}-${doc.title}-${doc.href}`}>
                  <button
                    type="button"
                    onClick={() => go(doc)}
                    onMouseEnter={() => setSelected(i)}
                    className={cn(
                      "notch-sm flex w-full items-center justify-between gap-4 px-4 py-3 text-left",
                      i === selected && "bg-navy-800 text-white"
                    )}
                  >
                    <span className="font-semibold">{doc.title}</span>
                    <span className="text-xs uppercase tracking-wide opacity-75">{doc.kind}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-gray-600" role="status">
              {index ? `Nothing found for "${query}".` : "Searching…"}
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
