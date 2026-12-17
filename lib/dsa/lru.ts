// Least-recently-used cache, bounded by total size AND by age.
//
// A JS Map iterates in insertion order, so "delete then re-insert on read"
// keeps the oldest entry at the front — the same behaviour as the textbook
// hash map + doubly linked list, with O(1) get, set and eviction.

type Entry<V> = { value: V; size: number; expiresAt: number };

export class LruCache<V> {
  private readonly map = new Map<string, Entry<V>>();
  private total = 0;
  private readonly maxSize: number;
  private readonly ttlMs: number;
  private readonly sizeOf: (value: V) => number;

  constructor(options: { maxSize: number; ttlMs?: number; sizeOf?: (value: V) => number }) {
    this.maxSize = options.maxSize;
    this.ttlMs = options.ttlMs ?? Infinity;
    this.sizeOf = options.sizeOf ?? (() => 1);
  }

  get(key: string): V | undefined {
    const entry = this.map.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= Date.now()) {
      this.delete(key);
      return undefined;
    }
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  set(key: string, value: V): void {
    this.delete(key);
    const size = this.sizeOf(value);
    if (size > this.maxSize) return; // would evict everything else for one item
    this.map.set(key, { value, size, expiresAt: Date.now() + this.ttlMs });
    this.total += size;
    while (this.total > this.maxSize) {
      const oldest = this.map.keys().next().value;
      if (oldest === undefined) break;
      this.delete(oldest);
    }
  }

  delete(key: string): void {
    const entry = this.map.get(key);
    if (!entry) return;
    this.total -= entry.size;
    this.map.delete(key);
  }

  get count(): number {
    return this.map.size;
  }

  get size(): number {
    return this.total;
  }
}
