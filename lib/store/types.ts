export type StoredDoc = { _id: string; _type: string };

export type NewDoc = StoredDoc & Record<string, unknown>;

export type Change =
  | { createIfNotExists: NewDoc }
  | { update: string; set: Record<string, unknown> };

export type Patch = { set?: Record<string, unknown>; inc?: Record<string, number>; unset?: string[] };

// Everything private (orders, reader access, enquiries, book pages) goes
// through this interface. Records are addressed by exact id, so lookups are
// O(1) and writing the same thing twice is harmless.
export interface RecordStore {
  get<T extends StoredDoc>(id: string): Promise<T | null>;
  getMany<T extends StoredDoc>(ids: string[]): Promise<(T | null)[]>;
  list<T extends StoredDoc>(type: string, limit: number): Promise<T[]>;
  replace(doc: NewDoc): Promise<void>;
  /** Atomic. Rejects if the record does not exist. */
  update<T extends StoredDoc>(id: string, patch: Patch): Promise<T>;
  /** All changes succeed together or none do. */
  commit(changes: Change[]): Promise<void>;
  remove(id: string): Promise<void>;
  putFile(name: string, bytes: Buffer): Promise<string>;
  getFile(ref: string): Promise<Buffer>;
  putImage(name: string, contentType: string, bytes: Buffer): Promise<Record<string, unknown>>;
}

// Sanity never serves ids containing a dot to the public, even on a public
// dataset. Every private record id MUST start with this prefix.
export const PRIVATE = "private.";
