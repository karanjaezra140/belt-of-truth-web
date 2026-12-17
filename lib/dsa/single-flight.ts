// Collapses identical work that is already in progress. When 500 readers open
// the same page in the same second, the page is fetched and decrypted once and
// all 500 await the same promise (prevents a "cache stampede").

export class SingleFlight<V> {
  private readonly inFlight = new Map<string, Promise<V>>();

  run(key: string, work: () => Promise<V>): Promise<V> {
    const existing = this.inFlight.get(key);
    if (existing) return existing;
    const promise = work().finally(() => this.inFlight.delete(key));
    this.inFlight.set(key, promise);
    return promise;
  }
}
