// Moves records from the first version of the website to ids that start with
// "private.", which Sanity never shows without a login. Each one is copied and
// the original deleted in a single transaction.
//
//   npm run protect-records              shows what would change
//   npm run protect-records -- --apply   makes the change
//
// Safe to run more than once.
import { createHash } from "node:crypto";
import { createClient } from "@sanity/client";

const token = process.env.SANITY_API_TOKEN;
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
if (!token || !projectId) {
  console.error("SANITY_API_TOKEN and NEXT_PUBLIC_SANITY_PROJECT_ID must be set in .env.local.");
  process.exit(1);
}

const apply = process.argv.includes("--apply");
const options = { projectId, dataset, apiVersion: "2025-01-01", useCdn: false };
const client = createClient({ ...options, token, perspective: "raw" });
const visitor = createClient(options);

const hash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 40);
const TYPES = ["contactSubmission", "donation", "mpesaTransaction", "ebookAccess", "order", "loginCode", "bookPage"];

const records = await client.fetch(
  `*[_type in $types && !(_id in path("private.**"))] | order(_createdAt asc)`,
  { types: TYPES }
);
const counts = Object.fromEntries(TYPES.map((type) => [type, 0]));
for (const record of records) counts[record._type]++;
console.log(`Not protected yet in "${dataset}":`);
console.table(counts);

if (!apply) {
  console.log("Nothing was changed. Run again with --apply to protect these records.");
  process.exit(0);
}

// Must match accessId() in lib/reader.ts, so old buyers keep their books.
function privateId(record) {
  if (record._type === "ebookAccess" && record.buyerEmail && record.book?._ref) {
    return `private.access.${hash(`${record.buyerEmail.trim().toLowerCase()}|${record.book._ref}`)}`;
  }
  return `private.${record._type}.${record._id.replace(/[^a-zA-Z0-9-]/g, "-")}`;
}

let moved = 0;
const created = new Set();
for (const record of records) {
  const { _id, _createdAt } = record;
  const id = privateId(record);
  let copy = { ...record, _id: id };
  for (const field of ["_rev", "_createdAt", "_updatedAt"]) delete copy[field];
  if (record._type === "ebookAccess") {
    copy.createdAt ??= _createdAt;
    const existing = await client.getDocument(id);
    if (existing && !created.has(id)) {
      // The new website already has the current record (perhaps blocked by an
      // admin), so it wins.
      copy = existing;
    } else if (existing) {
      // Two old records for one buyer and book: open if either was open.
      copy.revoked = Boolean(existing.revoked && record.revoked);
    }
  }
  created.add(id);
  await client.transaction().createOrReplace(copy).delete(_id).commit();
  moved++;
}

const left = await visitor.fetch(`count(*[_type in $types])`, { types: TYPES });
console.log(`Protected ${moved} records. A visitor without a login can now read ${left}.`);
process.exit(left === 0 ? 0 : 1);
