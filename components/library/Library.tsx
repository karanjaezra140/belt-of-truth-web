"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { HiOutlineCheckCircle, HiOutlineDownload, HiOutlineTrash, HiX } from "react-icons/hi";
import { InstallSteps } from "@/components/library/InstallSteps";
import { Reader } from "@/components/library/Reader";
import { SignIn } from "@/components/library/SignIn";
import { useInstall } from "@/lib/install";
import {
  listSaved,
  needsRecheck,
  OFFLINE_DAYS,
  removeAllSaved,
  removeSaved,
  saveBook,
  syncSaved,
  type LibraryBook,
  type SavedBook,
} from "@/lib/offline";
import { api, errorText } from "@/lib/utils";

type Shelf = {
  signedIn: boolean;
  preview?: boolean;
  email?: string;
  limited?: boolean;
  books: LibraryBook[];
};

function Cover({ book, saved }: { book: LibraryBook; saved?: SavedBook }) {
  const [local, setLocal] = useState<string | null>(null);
  const blob = saved?.coverData ?? null;
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    // The address exists only in the browser, so it has to be set here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocal(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  const src = local ?? book.cover;
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
  ) : (
    <span className="flex h-full items-center justify-center bg-navy-800 p-4 text-center font-display text-lg font-bold text-white">
      {book.title}
    </span>
  );
}

export function Library() {
  const { isApp } = useInstall();
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [offline, setOffline] = useState(false);
  const [saved, setSaved] = useState<ReadonlyMap<string, SavedBook>>(new Map());
  const [progress, setProgress] = useState<{ id: string; done: number } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [showSignIn, setShowSignIn] = useState(false);
  const installDialog = useRef<HTMLDialogElement>(null);

  // An open book adds a history entry, so the phone's back button closes it.
  const openBook = useCallback((id: string) => {
    history.pushState(null, "", "/library");
    setOpenId(id);
  }, []);
  const closeReader = useCallback(() => history.back(), []);

  const refresh = useCallback(async () => {
    const keep = (books: SavedBook[]) => setSaved(new Map(books.map((b) => [b.id, b])));
    let next: Shelf;
    try {
      next = await api<Shelf>("/api/library");
      setOffline(false);
      setError("");
      if (next.signedIn && next.email && !next.limited) {
        keep(await syncSaved(next.email, next.books).catch(() => []));
      } else {
        keep(await listSaved().catch(() => []));
      }
    } catch (reason) {
      // No connection: show what is saved in the app.
      const books = await listSaved().catch(() => [] as SavedBook[]);
      keep(books);
      setOffline(true);
      if (books.length === 0) setError(errorText(reason));
      next = { signedIn: books.length > 0, email: books[0]?.email, books };
    }
    setShelf(next);

    // Arriving from an email link: open that book straight away.
    const params = new URLSearchParams(location.search);
    const wanted = next.books.find((book) => book.slug === params.get("book"));
    if (params.get("notice") === "expired") {
      setNotice("That link has expired. Sign in with your email to open your books.");
    }
    if (params.has("notice") || wanted) history.replaceState(null, "", "/library");
    if (wanted) openBook(wanted.id);
  }, [openBook]);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server
    void refresh();
    const back = () => void refresh();
    const closeBook = () => setOpenId(null);
    window.addEventListener("online", back);
    window.addEventListener("popstate", closeBook);
    return () => {
      window.removeEventListener("online", back);
      window.removeEventListener("popstate", closeBook);
    };
  }, [refresh]);

  async function save(book: LibraryBook) {
    if (!isApp) {
      installDialog.current?.showModal();
      return;
    }
    setError("");
    setProgress({ id: book.id, done: 0 });
    try {
      await saveBook(book, shelf!.email!, (done) => setProgress({ id: book.id, done }));
      setSaved(new Map((await listSaved()).map((b) => [b.id, b])));
    } catch (reason) {
      setError(
        reason instanceof DOMException && reason.name === "QuotaExceededError"
          ? "Your phone does not have enough free space for this book."
          : errorText(reason)
      );
    } finally {
      setProgress(null);
    }
  }

  async function signOut() {
    const message =
      saved.size > 0
        ? "Sign out? Books saved in this app will be removed. You can save them again later."
        : "Sign out of your library?";
    if (!confirm(message)) return;
    try {
      await api("/api/library/logout", { method: "POST" });
      await removeAllSaved().catch(() => {});
      setSaved(new Map());
      setShelf({ signedIn: false, books: [] });
    } catch (reason) {
      setError(errorText(reason));
    }
  }

  const open = shelf?.books.find((book) => book.id === openId);
  if (open) return <Reader book={open} saved={saved.has(open.id)} onClose={closeReader} />;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-navy-950 px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))] text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4">
          {/* A plain link: the rest of the site is not stored for offline use. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="flex min-w-0 flex-1 items-center gap-3">
            <Image src="/icons/icon-192.png" alt="" width={44} height={44} unoptimized />
            <span className="truncate font-display text-xl font-bold">Belt of Truth Library</span>
          </a>
          {shelf?.signedIn && !shelf.preview && !offline && (
            <button type="button" onClick={signOut} className="font-semibold text-gold-500 hover:underline">
              Sign out
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
        {offline && saved.size > 0 && (
          <p className="notch-sm mb-6 bg-navy-800 px-5 py-3 font-semibold text-white">
            You are offline. These are the books saved in your app.
          </p>
        )}
        {notice && (
          <p className="notch-sm mb-6 border border-gold-500 bg-gold-500/15 px-5 py-3 text-navy-950">{notice}</p>
        )}
        {error && (
          <div role="alert" className="notch-sm mb-6 flex flex-wrap items-center gap-4 border border-red-300 bg-red-50 px-5 py-3 text-red-800">
            {error}
            <button type="button" onClick={() => void refresh()} className="font-bold underline">
              Try again
            </button>
          </div>
        )}

        {!shelf ? (
          <p role="status" className="animate-pulse py-24 text-center text-lg text-gray-600">
            Opening your library
          </p>
        ) : !shelf.signedIn || showSignIn ? (
          !offline && (
            <div className="py-8">
              <SignIn
                onDone={() => {
                  setNotice("");
                  setShowSignIn(false);
                  void refresh();
                }}
              />
              <p className="mt-8 text-center text-gray-700">
                No book yet?{" "}
                <a href="/resources" className="font-bold text-navy-800 underline">
                  See our books
                </a>
              </p>
            </div>
          )
        ) : (
          <>
            <h1 className="font-display text-4xl font-bold text-navy-950">My books</h1>
            <p className="mt-2 break-words text-gray-700">
              {shelf.email}
              {shelf.limited && (
                <>
                  {" · "}
                  <button type="button" onClick={() => setShowSignIn(true)} className="font-semibold text-navy-800 underline">
                    Sign in to see all your books
                  </button>
                </>
              )}
            </p>

            {shelf.books.length === 0 ? (
              <p className="notch mt-8 bg-white p-10 text-center text-lg text-gray-700 shadow-md">
                There are no books on this email yet.{" "}
                <a href="/resources" className="font-bold text-navy-800 underline">
                  See our books
                </a>
              </p>
            ) : (
              <ul className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
                {shelf.books.map((book) => {
                  const local = saved.get(book.id);
                  const saving = progress?.id === book.id ? progress : null;
                  const locked = offline && local ? needsRecheck(local) : false;
                  return (
                    <li key={book.id} className="notch group flex flex-col overflow-hidden bg-white shadow-lg">
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => openBook(book.id)}
                        aria-label={`Read ${book.title}`}
                        className="aspect-[5/6] overflow-hidden bg-navy-950"
                      >
                        <Cover book={book} saved={local} />
                      </button>
                      <div className="flex flex-1 flex-col p-6">
                        <h2 className="font-display text-xl font-bold text-navy-950">{book.title}</h2>
                        <p className="mt-1 text-gray-600">{book.pages} pages</p>
                        {locked ? (
                          <p className="mt-4 text-navy-950">
                            Connect to the internet once to keep reading. We check every {OFFLINE_DAYS} days.
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openBook(book.id)}
                            className="notch-sm mt-5 bg-navy-800 px-5 py-3 font-bold text-white transition-colors hover:bg-navy-950"
                          >
                            Read now
                          </button>
                        )}
                        {saving ? (
                          <div className="mt-4">
                            <progress value={saving.done} max={book.pages} className="h-2 w-full accent-[var(--color-gold-600)]" />
                            <p role="status" className="text-sm text-gray-700">
                              Saving {saving.done} of {book.pages}. Keep the app open.
                            </p>
                          </div>
                        ) : local ? (
                          <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                            <span className="flex items-center gap-1.5 font-semibold text-green-800">
                              <HiOutlineCheckCircle className="text-lg" /> Saved for offline
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${book.title} from this app`}
                              onClick={async () => {
                                if (!confirm("Remove this book from the app? You can save it again later.")) return;
                                await removeSaved(book.id).catch(() => {});
                                setSaved(new Map([...saved].filter(([id]) => id !== book.id)));
                              }}
                              className="rounded-full p-2 text-lg text-gray-600 hover:bg-gray-100 hover:text-red-700"
                            >
                              <HiOutlineTrash />
                            </button>
                          </div>
                        ) : (
                          !offline &&
                          !shelf.preview && (
                            <button
                              type="button"
                              disabled={progress !== null}
                              onClick={() => void save(book)}
                              className="notch-sm mt-3 inline-flex items-center justify-center gap-2 border-2 border-gold-500 px-5 py-2.5 font-bold text-navy-950 transition-colors hover:bg-gold-500 disabled:opacity-50"
                            >
                              <HiOutlineDownload className="text-xl" /> Download to app
                            </button>
                          )
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </main>

      <dialog
        ref={installDialog}
        aria-labelledby="install-title"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="notch m-auto w-[min(92vw,460px)] bg-white p-0 open:animate-pop"
      >
        <div className="p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id="install-title" className="font-display text-2xl font-bold text-navy-950">
              Download it to the app
            </h2>
            <button type="button" aria-label="Close" onClick={() => installDialog.current?.close()} className="text-2xl text-gray-600 hover:text-navy-950">
              <HiX />
            </button>
          </div>
          <p className="mb-6 mt-3 leading-relaxed text-gray-700">
            Offline books open only in the Belt of Truth app. Install it, sign in with the same
            email, then tap Download to app again.
          </p>
          <InstallSteps />
        </div>
      </dialog>
    </div>
  );
}
