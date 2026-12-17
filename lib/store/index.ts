import { isDemo } from "@/lib/config";
import { sanityWriteClient } from "@/lib/sanity/client";
import { shared } from "@/lib/shared";
import { demoSeed } from "./demo-seed";
import { createDemoStore } from "./demo-store";
import { createSanityStore } from "./sanity-store";
import type { RecordStore } from "./types";

export { PRIVATE } from "./types";
export type { Change, NewDoc, RecordStore, StoredDoc } from "./types";

export const store: RecordStore | null = isDemo
  ? shared("demo-store", () => createDemoStore(demoSeed))
  : sanityWriteClient
    ? createSanityStore(sanityWriteClient)
    : null;

export function requireStore(): RecordStore {
  if (!store) throw new Error("SANITY_API_TOKEN is not configured");
  return store;
}
