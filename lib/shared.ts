// Next.js may load the same file separately for each API route, giving every
// route its own copy of a plain module variable. Caches kept here are truly
// shared, so clearing one in the dashboard also clears it for readers.

const holder = globalThis as typeof globalThis & { __botShared?: Map<string, unknown> };

export function shared<T>(name: string, create: () => T): T {
  const all = (holder.__botShared ??= new Map());
  if (!all.has(name)) all.set(name, create());
  return all.get(name) as T;
}
