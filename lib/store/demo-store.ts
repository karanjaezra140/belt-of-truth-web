import { mkdir, readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { Change, NewDoc, Patch, RecordStore, StoredDoc } from "./types";

// A JSON-file stand-in for Sanity, used only by `npm run demo`.

const ROOT = path.join(/* turbopackIgnore: true */ process.cwd(), ".demo");
const DB = path.join(ROOT, "db.json");

export function createDemoStore(seed: NewDoc[]): RecordStore {
  let ready: Promise<Map<string, NewDoc>> | null = null;
  let writing: Promise<void> = Promise.resolve();

  async function open() {
    await mkdir(path.join(ROOT, "files"), { recursive: true });
    const rows = await readFile(DB, "utf8")
      .then((text) => JSON.parse(text) as NewDoc[])
      .catch(() => seed);
    return new Map(rows.map((row) => [row._id, row]));
  }
  const load = () => (ready ??= open());

  async function save() {
    const rows = [...(await load()).values()];
    writing = writing.then(() => writeFile(DB, JSON.stringify(rows, null, 2)));
    await writing;
  }

  return {
    async get<T extends StoredDoc>(id: string) {
      return ((await load()).get(id) as unknown as T | undefined) ?? null;
    },
    async getMany<T extends StoredDoc>(ids: string[]) {
      const rows = await load();
      return ids.map((id) => (rows.get(id) as unknown as T | undefined) ?? null);
    },
    async list<T extends StoredDoc>(type: string, limit: number) {
      const rows = [...(await load()).values()].filter((row) => row._type === type);
      return rows.reverse().slice(0, limit) as unknown as T[];
    },
    async replace(doc: NewDoc) {
      (await load()).set(doc._id, doc);
      await save();
    },
    async update<T extends StoredDoc>(id: string, patch: Patch) {
      const rows = await load();
      const row = rows.get(id);
      if (!row) throw new Error(`No record ${id}`);
      const next: NewDoc = { ...row, ...patch.set };
      for (const [key, by] of Object.entries(patch.inc ?? {})) {
        next[key] = Number(next[key] ?? 0) + by;
      }
      for (const key of patch.unset ?? []) delete next[key];
      rows.set(id, next);
      await save();
      return next as unknown as T;
    },
    async commit(changes: Change[]) {
      const rows = await load();
      for (const change of changes) {
        if ("createIfNotExists" in change) {
          const doc = change.createIfNotExists;
          if (!rows.has(doc._id)) rows.set(doc._id, doc);
        } else {
          const row = rows.get(change.update);
          if (!row) throw new Error(`No record ${change.update}`);
          rows.set(change.update, { ...row, ...change.set });
        }
      }
      await save();
    },
    async remove(id: string) {
      (await load()).delete(id);
      await save();
    },
    async putFile(_name: string, bytes: Buffer) {
      await load();
      const ref = randomUUID();
      await writeFile(path.join(ROOT, "files", ref), bytes);
      return ref;
    },
    async getFile(ref: string) {
      return readFile(path.join(ROOT, "files", path.basename(ref)));
    },
    async putImage(_name: string, _contentType: string, bytes: Buffer) {
      const { default: sharp } = await import("sharp");
      const small = await sharp(bytes).resize(900, 900, { fit: "inside" }).webp().toBuffer();
      return { url: `data:image/webp;base64,${small.toString("base64")}` };
    },
  };
}
