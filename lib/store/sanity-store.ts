import type { SanityClient } from "next-sanity";
import { dataset, projectId } from "@/sanity/env";
import type { Change, NewDoc, Patch, RecordStore, StoredDoc } from "./types";

export function createSanityStore(client: SanityClient): RecordStore {
  return {
    async get<T extends StoredDoc>(id: string) {
      return ((await client.getDocument(id)) as unknown as T | undefined) ?? null;
    },
    async getMany<T extends StoredDoc>(ids: string[]) {
      if (ids.length === 0) return [];
      return (await client.getDocuments(ids)) as unknown as (T | null)[];
    },
    async list<T extends StoredDoc>(type: string, limit: number) {
      return client.fetch<T[]>(
        `*[_type == $type && !(_id in path("drafts.**"))] | order(_createdAt desc)[0...$limit]`,
        { type, limit }
      );
    },
    async replace(doc: NewDoc) {
      await client.createOrReplace(doc);
    },
    async update<T extends StoredDoc>(id: string, change: Patch) {
      let patch = client.patch(id);
      if (change.set) patch = patch.set(change.set);
      if (change.inc) {
        const zeroes = Object.fromEntries(Object.keys(change.inc).map((key) => [key, 0]));
        patch = patch.setIfMissing(zeroes).inc(change.inc);
      }
      if (change.unset) patch = patch.unset(change.unset);
      return (await patch.commit()) as unknown as T;
    },
    async commit(changes: Change[]) {
      let tx = client.transaction();
      for (const change of changes) {
        tx =
          "createIfNotExists" in change
            ? tx.createIfNotExists(change.createIfNotExists)
            : tx.patch(change.update, (p) => p.set(change.set));
      }
      await tx.commit();
    },
    async remove(id: string) {
      await client.delete(id);
    },
    async putFile(name: string, bytes: Buffer) {
      const asset = await client.assets.upload("file", bytes, {
        filename: name,
        contentType: "application/octet-stream",
      });
      return asset._id;
    },
    async getFile(ref: string) {
      // "file-<hash>-<ext>" maps directly to its CDN address — no query needed.
      const [, hash, extension] = ref.split("-");
      const response = await fetch(
        `https://cdn.sanity.io/files/${projectId}/${dataset}/${hash}.${extension}`,
        { cache: "no-store", signal: AbortSignal.timeout(20_000) }
      );
      if (!response.ok) throw new Error(`Stored file ${ref} returned ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    },
    async putImage(name: string, contentType: string, bytes: Buffer) {
      const asset = await client.assets.upload("image", bytes, { filename: name, contentType });
      return { _type: "image", asset: { _type: "reference", _ref: asset._id } };
    },
  };
}
