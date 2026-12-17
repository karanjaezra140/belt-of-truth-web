import { runPool } from "@/lib/dsa/pool";

// Books saved inside the installed app.
//
// Pages are kept in the app's own private storage, encrypted with a key the
// browser refuses to export. They never appear in the phone's Downloads or
// Gallery, and copying the storage to another phone gives unreadable data.

export type LibraryBook = {
  id: string;
  slug: string;
  title: string;
  pages: number;
  cover: string | null;
  version: string;
};

export type SavedBook = LibraryBook & {
  email: string;
  coverData: Blob | null;
  savedAt: number;
  /** Last time the server confirmed this reader still owns the book. */
  checkedAt: number;
};

type EncryptedPage = { iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer };

export const OFFLINE_DAYS = 30;
const OFFLINE_MS = OFFLINE_DAYS * 24 * 60 * 60 * 1000;

export const needsRecheck = (book: SavedBook) => Date.now() - book.checkedAt > OFFLINE_MS;

let opening: Promise<IDBDatabase> | undefined;

function openDb(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("belt-of-truth-library", 1);
    request.onupgradeneeded = () => {
      for (const name of ["books", "pages", "keys"]) request.result.createObjectStore(name);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

async function run<T>(
  store: string,
  mode: IDBTransactionMode,
  action: (s: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = action(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = tx.onerror = () => reject(tx.error ?? request.error);
  });
}

async function getKey(): Promise<CryptoKey> {
  const existing = await run<CryptoKey | undefined>("keys", "readonly", (s) => s.get("main"));
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
  try {
    // add() fails if another tab created the key first; then theirs is used.
    await run("keys", "readwrite", (s) => s.add(key, "main"));
    return key;
  } catch {
    return run<CryptoKey>("keys", "readonly", (s) => s.get("main"));
  }
}

// Zero-padded so that a book's pages sit together, in order, in the index.
const pageKey = (id: string, page: number) => `${id}|${String(page).padStart(5, "0")}`;
const pageRange = (id: string) => IDBKeyRange.bound(`${id}|`, `${id}|￿`);

export const listSaved = () => run<SavedBook[]>("books", "readonly", (s) => s.getAll());

export async function removeSaved(id: string) {
  await run("books", "readwrite", (s) => s.delete(id));
  await run("pages", "readwrite", (s) => s.delete(pageRange(id)));
}

export async function removeAllSaved() {
  await run("books", "readwrite", (s) => s.clear());
  await run("pages", "readwrite", (s) => s.clear());
}

export async function readSavedPage(id: string, page: number): Promise<Blob | null> {
  const row = await run<EncryptedPage | undefined>("pages", "readonly", (s) =>
    s.get(pageKey(id, page))
  );
  if (!row) return null;
  const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: row.iv }, await getKey(), row.data);
  return new Blob([data], { type: "image/webp" });
}

export const pageUrl = (slug: string, page: number) =>
  `/api/ebooks/${encodeURIComponent(slug)}/page/${page}`;

/** Saves every page. Safe to interrupt: pages already stored are skipped next time. */
export async function saveBook(
  book: LibraryBook,
  email: string,
  onProgress: (done: number) => void
) {
  const key = await getKey();
  // A partial save left by another account or an older edition must not be mixed in.
  const owner = `${email}|${book.version}`;
  const ownerKey = `owner:${book.id}`;
  const previous = await run<string | undefined>("keys", "readonly", (s) => s.get(ownerKey));
  if (previous !== owner) {
    await removeSaved(book.id);
    await run("keys", "readwrite", (s) => s.put(owner, ownerKey));
  }

  const have = new Set(
    (await run<IDBValidKey[]>("pages", "readonly", (s) => s.getAllKeys(pageRange(book.id)))).map(String)
  );
  const missing = Array.from({ length: book.pages }, (_, i) => i + 1).filter(
    (page) => !have.has(pageKey(book.id, page))
  );
  let done = book.pages - missing.length;
  onProgress(done);

  // Ask the phone not to clear this storage when space runs low.
  await navigator.storage?.persist?.().catch(() => false);

  await runPool(missing, 4, async (page) => {
    const response = await fetch(pageUrl(book.slug, page));
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error ?? "A page could not be saved. Please try again.");
    }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      await response.arrayBuffer()
    );
    const row: EncryptedPage = { iv, data };
    await run("pages", "readwrite", (s) => s.put(row, pageKey(book.id, page)));
    onProgress(++done);
  });

  const coverData = book.cover
    ? await fetch(book.cover).then((r) => (r.ok ? r.blob() : null)).catch(() => null)
    : null;
  const now = Date.now();
  const saved: SavedBook = { ...book, email, coverData, savedAt: now, checkedAt: now };
  await run("books", "readwrite", (s) => s.put(saved, book.id));
}

/** After the server lists what the reader owns: refresh dates, drop the rest. */
export async function syncSaved(email: string, owned: LibraryBook[]): Promise<SavedBook[]> {
  const byId = new Map(owned.map((book) => [book.id, book]));
  const kept: SavedBook[] = [];
  for (const saved of await listSaved()) {
    const current = byId.get(saved.id);
    if (!current || saved.email !== email || saved.version !== current.version) {
      await removeSaved(saved.id);
      continue;
    }
    const fresh = { ...saved, checkedAt: Date.now() };
    await run("books", "readwrite", (s) => s.put(fresh, saved.id));
    kept.push(fresh);
  }
  return kept;
}
