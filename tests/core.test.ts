import { test } from "node:test";
import assert from "node:assert/strict";
import { LruCache } from "../lib/dsa/lru.ts";
import { SingleFlight } from "../lib/dsa/single-flight.ts";
import { runPool } from "../lib/dsa/pool.ts";
import { SearchIndex, type SearchDoc } from "../lib/dsa/search-index.ts";
import { normalizeKenyanPhone } from "../lib/phone.ts";
import { CartError, priceCart, type CatalogueItem } from "../lib/pricing.ts";
import { BUILT_IN_DEVOTIONS, devotionFor } from "../lib/devotions.ts";
import { addDays, nairobiDate } from "../lib/dates.ts";
import { currentNotices, isSafeLink } from "../lib/notices.ts";
import { arrangeTeam, LEADERSHIP_ROLES } from "../lib/team.ts";
import { checkPush, darajaTime, readCallback, readPushStatus, sendPush } from "../lib/daraja.ts";
import { decryptBytes, encryptBytes, signToken, verifyToken } from "../lib/crypto.ts";

test("LRU evicts the least recently used entry and respects byte size", () => {
  const cache = new LruCache<string>({ maxSize: 6, sizeOf: (v) => v.length });
  cache.set("a", "11");
  cache.set("b", "22");
  cache.set("c", "33");
  cache.get("a");
  cache.set("d", "44");
  assert.equal(cache.get("b"), undefined);
  assert.equal(cache.get("a"), "11");
  assert.equal(cache.size, 6);
  cache.set("huge", "1234567");
  assert.equal(cache.get("huge"), undefined);
  assert.equal(cache.count, 3);
});

test("LRU entries expire", async () => {
  const cache = new LruCache<number>({ maxSize: 5, ttlMs: 5 });
  cache.set("a", 1);
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(cache.get("a"), undefined);
  assert.equal(cache.size, 0);
});

test("single flight runs concurrent identical work once, and retries after failure", async () => {
  const flight = new SingleFlight<number>();
  let calls = 0;
  const work = async () => {
    calls++;
    await new Promise((r) => setTimeout(r, 5));
    return 42;
  };
  const results = await Promise.all(Array.from({ length: 500 }, () => flight.run("k", work)));
  assert.equal(calls, 1);
  assert.ok(results.every((r) => r === 42));
  await assert.rejects(flight.run("x", async () => Promise.reject(new Error("no"))));
  assert.equal(await flight.run("x", async () => 7), 7);
});

test("pool never exceeds its concurrency limit and completes everything", async () => {
  let active = 0;
  let peak = 0;
  const done: number[] = [];
  await runPool([...Array(25).keys()], 4, async (n) => {
    peak = Math.max(peak, ++active);
    await new Promise((r) => setTimeout(r, 1));
    active--;
    done.push(n);
  });
  assert.equal(peak, 4);
  assert.equal(done.length, 25);
});

test("search matches prefixes, requires all words, ranks titles first", () => {
  const docs: SearchDoc[] = [
    { title: "Contact", text: "mentor with us", href: "/contact", kind: "Page" },
    { title: "One-on-One Mentorship", text: "personal guidance", href: "/programs", kind: "Program" },
    { title: "Hoodie", text: "branded navy hoodie", href: "/shop", kind: "Product" },
  ];
  const index = new SearchIndex(docs);
  assert.deepEqual(index.search("mentor").map((d) => d.href), ["/programs", "/contact"]);
  assert.deepEqual(index.search("navy hood").map((d) => d.href), ["/shop"]);
  assert.deepEqual(index.search("navy mentor"), []);
  assert.deepEqual(index.search("  "), []);
});

test("Kenyan phone numbers are normalised", () => {
  for (const input of ["0712345678", "712345678", "254712345678", "+254 712-345-678"]) {
    assert.equal(normalizeKenyanPhone(input), "+254712345678");
  }
  assert.equal(normalizeKenyanPhone("0110345678"), "+254110345678");
  for (const bad of ["", "07123", "0812345678", "+255712345678"]) {
    assert.equal(normalizeKenyanPhone(bad), null);
  }
});

const catalogue: CatalogueItem[] = [
  { kind: "book", id: "b1", slug: "book", title: "Book", priceKes: 500, available: true },
  { kind: "product", id: "p1", slug: "tee", title: "Tee", priceKes: 1200, available: true, sizes: ["M", "L"] },
  { kind: "product", id: "p2", slug: "cap", title: "Cap", priceKes: 800, available: false },
];

test("cart pricing ignores the client, merges lines, caps books at one", () => {
  const result = priceCart(
    [
      { kind: "book", id: "b1", quantity: 9 },
      { kind: "product", id: "p1", quantity: 1, size: "M" },
      { kind: "product", id: "p1", quantity: 2, size: "M" },
    ],
    catalogue,
    300
  );
  assert.equal(result.lines.length, 2);
  assert.equal(result.subtotalKes, 500 + 3 * 1200);
  assert.equal(result.totalKes, 4400);
  assert.equal(priceCart([{ kind: "book", id: "b1", quantity: 1 }], catalogue, 300).totalKes, 500);
});

test("cart rejects missing, sold-out and size-less items", () => {
  assert.throws(() => priceCart([], catalogue, 0), CartError);
  assert.throws(() => priceCart([{ kind: "product", id: "nope", quantity: 1 }], catalogue, 0), CartError);
  assert.throws(() => priceCart([{ kind: "product", id: "p2", quantity: 1 }], catalogue, 0), CartError);
  assert.throws(() => priceCart([{ kind: "product", id: "p1", quantity: 1 }], catalogue, 0), CartError);
});

test("tokens reject tampering, wrong purpose and expiry", () => {
  const token = signToken("s", "session", { email: "a@b.c", exp: Date.now() + 1000 });
  assert.equal(verifyToken<{ email: string; exp: number }>("s", "session", token)?.email, "a@b.c");
  assert.equal(verifyToken("s", "link", token), null);
  assert.equal(verifyToken("other", "session", token), null);
  assert.equal(verifyToken("s", "session", `x${token}`), null);
  assert.equal(verifyToken("s", "session", signToken("s", "session", { exp: 1 })), null);
});

test("book pages decrypt only with the right key and page", () => {
  const page = Buffer.from("page image bytes");
  const sealed = encryptBytes("key", "book:1", page);
  assert.ok(!sealed.includes(page));
  assert.deepEqual(decryptBytes("key", "book:1", sealed), page);
  assert.throws(() => decryptBytes("key", "book:2", sealed));
  assert.throws(() => decryptBytes("wrong", "book:1", sealed));
});

test("the devotion changes at midnight in Nairobi and never repeats within 31 days", () => {
  assert.equal(nairobiDate(Date.parse("2026-12-17T20:59:59Z")), "2026-12-17");
  assert.equal(nairobiDate(Date.parse("2026-12-17T21:00:00Z")), "2026-12-18");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  const titles = new Set(
    Array.from({ length: 31 }, (_, i) => devotionFor(addDays("2026-12-17", i), []).title)
  );
  assert.equal(titles.size, BUILT_IN_DEVOTIONS.length);
  const own = { date: "2026-12-20", title: "Mine", verse: "v", ref: "r", message: "m" };
  assert.equal(devotionFor("2026-12-20", [own]), own);
  assert.notEqual(devotionFor("2026-12-21", [own]).title, "Mine");
});

test("notices respect their dates, sort newest first and drop unsafe links", () => {
  const now = Date.parse("2026-12-17T12:00:00Z");
  const make = (id: string, publishedAt: string, extra = {}) => ({
    _id: id, title: id, message: "m", publishedAt, ...extra,
  });
  const shown = currentNotices(
    [
      make("old", "2026-12-01T00:00:00Z", { link: "javascript:alert(1)" }),
      make("new", "2026-12-16T00:00:00Z", { link: "/shop" }),
      make("future", "2026-12-18T00:00:00Z"),
      make("expired", "2026-12-02T00:00:00Z", { expiresAt: "2026-12-10T00:00:00Z" }),
    ],
    now
  );
  assert.deepEqual(shown.map((n) => [n._id, n.link]), [["new", "/shop"], ["old", undefined]]);
  for (const bad of ["//evil.com", "/\\evil.com", "http://x.com", "shop"]) assert.ok(!isSafeLink(bad));
});

test("the team keeps its role order and shows open positions", () => {
  const team = arrangeTeam([
    { _id: "v", name: "V", role: "Volunteer" },
    { _id: "m", name: "M", role: "Committee Member" },
    { _id: "t", name: "T", role: "Treasurer" },
    { _id: "x", role: "Secretary" },
  ]);
  assert.equal(team.length, LEADERSHIP_ROLES.length + 2);
  assert.equal(team.find((p) => p.role === "Treasurer")?.name, "T");
  assert.equal(team.find((p) => p.role === "Secretary")?.name, undefined);
  assert.deepEqual(team.slice(-2).map((p) => p._id), ["m", "v"]);
});

test("Safaricom: prompt is sent correctly and its answers are read safely", async () => {
  assert.equal(darajaTime(Date.parse("2026-12-17T21:05:09Z")), "20261218000509");
  Object.assign(process.env, {
    MPESA_CONSUMER_KEY: "k", MPESA_CONSUMER_SECRET: "s", MPESA_TILL_NUMBER: "174379",
    MPESA_PASSKEY: "p", MPESA_ENV: "sandbox",
  });
  const sent: { url: string; body: Record<string, unknown> }[] = [];
  let answer: Record<string, unknown> = { ResponseCode: "0", CheckoutRequestID: "ws_1" };
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (url.includes("/oauth/")) return Response.json({ access_token: "t", expires_in: "3599" });
    sent.push({ url, body: JSON.parse(String(init?.body)) });
    return Response.json(answer);
  }) as typeof fetch;
  try {
    const push = { phone: "+254712345678", amountKes: 500, callbackUrl: "https://x.org/cb" };
    assert.deepEqual(await sendPush(push), { requestId: "ws_1" });
    const { body } = sent[0];
    assert.equal(body.PhoneNumber, "254712345678");
    assert.equal(body.Amount, 500);
    assert.equal(
      Buffer.from(String(body.Password), "base64").toString(),
      `174379p${body.Timestamp}`
    );
    answer = { errorCode: "400.002.02", errorMessage: "Bad Request" };
    assert.deepEqual(await sendPush(push), { error: "Bad Request" });
    answer = { ResponseCode: "0", ResultCode: "0", ResultDesc: "ok" };
    assert.equal((await checkPush("ws_1")).state, "paid");
    assert.equal(sent.at(-1)?.body.CheckoutRequestID, "ws_1");
  } finally {
    globalThis.fetch = realFetch;
  }
  // Still being processed, or no real answer: never treated as paid or failed.
  for (const reply of [{}, { errorCode: "500.001.1001" }, { ResponseCode: "0" }, { ResponseCode: "0", ResultCode: "4999" }]) {
    assert.equal(readPushStatus(reply).state, "waiting");
  }
  assert.equal(readPushStatus({ ResponseCode: "0", ResultCode: "1032" }).state, "failed");
  assert.equal(readCallback({ hello: 1 }), null);
  assert.equal(readCallback(null), null);
});
