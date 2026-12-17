// Lets the Library open without internet.
//
// Only the Library's own page, its scripts and its icons are kept here. Book
// pages are never cached by this file: the app stores them encrypted itself
// (see lib/offline.ts). Payments and account requests always use the network.

const CACHE = "library-v1";
const SHELL = "/library";
const FILES = /^\/(_next\/static\/|icons\/|manifest\.json$)/;

// Saves the page, then every script, style and font it mentions.
async function saveShell(response) {
  const cache = await caches.open(CACHE);
  const html = await response.clone().text();
  const files = new Set(html.match(/\/_next\/static\/[^"'\\\s<>)]+/g) ?? []);
  files.add("/icons/icon-192.png");
  const stored = new Set((await cache.keys()).map((request) => new URL(request.url).pathname));
  await Promise.all(
    [...files].map(async (file) => {
      if (stored.has(new URL(file, location.origin).pathname)) return;
      const fetched = await fetch(file);
      if (!fetched.ok) throw new Error(`Could not store ${file}`);
      await cache.put(file, fetched);
    })
  );
  // Stored last, so an offline visit never finds a page without its scripts.
  await cache.put(SHELL, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    fetch(SHELL, { cache: "no-store" }).then((response) => {
      if (!response.ok) throw new Error("Library page unavailable");
      return saveShell(response);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  // Library page: newest version when online, stored copy otherwise.
  if (request.mode === "navigate") {
    if (url.pathname !== SHELL) return;
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request, { signal: AbortSignal.timeout(6000) });
          if (response.ok) event.waitUntil(saveShell(response.clone()).catch(() => {}));
          return response;
        } catch {
          return (await caches.match(SHELL)) ?? Response.error();
        }
      })()
    );
    return;
  }

  // These files have a fingerprint in their name, so a stored copy is never stale.
  if (FILES.test(url.pathname)) {
    event.respondWith(
      caches.match(request, { ignoreVary: true }).then(
        (hit) =>
          hit ??
          fetch(request).then((response) => {
            // Only scripts used by the Library page are worth keeping.
            if (response.ok && request.referrer.startsWith(location.origin + SHELL)) {
              const copy = response.clone();
              event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
            }
            return response;
          })
      )
    );
  }
});
