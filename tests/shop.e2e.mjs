// Full purchase journey against a running demo server.
//   Terminal 1: npm run demo
//   Terminal 2: npm run test:shop
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import sharp from "sharp";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PASSWORD = process.env.ADMIN_PASSWORD;

// Each run looks like a new network, so earlier runs do not use up its limits.
const address = `10.${[1, 2, 3].map(() => Math.floor(Math.random() * 256)).join(".")}`;

/** A tiny browser: remembers cookies. */
function visitor() {
  const jar = new Map();
  return async (path, init = {}) => {
    const response = await fetch(new URL(path, BASE), {
      redirect: "manual",
      ...init,
      method: init.method ?? (init.json || init.body ? "POST" : "GET"),
      headers: {
        ...(init.json ? { "Content-Type": "application/json" } : {}),
        "x-forwarded-for": address,
        cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
      },
      body: init.json ? JSON.stringify(init.json) : init.body,
    });
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const at = pair.indexOf("=");
      if (/expires=thu, 01 jan 1970|max-age=0/i.test(line)) jar.delete(pair.slice(0, at));
      else jar.set(pair.slice(0, at), pair.slice(at + 1));
    }
    return response;
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const step = (text) => console.log(`ok  ${text}`);

async function waitFor(go, reference, status) {
  for (let i = 0; i < 12; i++) {
    const data = await (await go(`/api/checkout/status?reference=${reference}`)).json();
    if (data.status === status) return data;
    await sleep(1500);
  }
  assert.fail(`${reference} never became ${status}`);
}

async function mailTo(address, pattern) {
  for (let i = 0; i < 20; i++) {
    const names = (await readdir(".demo/outbox").catch(() => [])).filter((n) => n.endsWith(".txt"));
    for (const name of names.sort().reverse()) {
      const text = await readFile(`.demo/outbox/${name}`, "utf8");
      if (text.startsWith(`To: ${address}`) && pattern.test(text)) return text;
    }
    await sleep(300);
  }
  assert.fail(`No matching email to ${address}`);
}

const run = Date.now();
// A different phone each run, so the prompt limit is not reached.
const phone = `07${String(run).slice(-8, -1)}5`;
const email = `buyer-${run}@example.com`;
const buyer = { name: "Test Buyer", email, phone, method: "mpesa" };
const book = { kind: "book", id: "demo-book", quantity: 1 };
const tee = { kind: "product", id: "demo-sample-tee", quantity: 2, size: "M", colour: "Navy" };

const go = visitor();

// Validation
for (const [bad, label] of [
  [{ type: "cart", ...buyer, items: [] }, "empty cart"],
  [{ type: "cart", ...buyer, phone: "12345", items: [book] }, "bad phone number"],
  [{ type: "cart", ...buyer, items: [tee] }, "product without an address"],
  [{ type: "cart", ...buyer, items: [{ ...tee, size: undefined }] }, "product without a size"],
  [{ type: "cart", ...buyer, items: [{ kind: "product", id: "demo-sample-wristband", quantity: 1 }] }, "sold-out product"],
  [{ type: "donation", ...buyer, amountKes: 10 }, "tiny donation"],
]) {
  const response = await go("/api/checkout", { json: bad });
  assert.ok([400, 409].includes(response.status), `${label}: ${response.status}`);
}
step("bad orders are refused");

// Book + product, with a price the browser tries to change
assert.equal((await go("/api/ebooks/sample-book/page/1")).status, 401);
step("a book page is refused before buying");
const order = await (
  await go("/api/checkout", {
    json: {
      type: "cart",
      ...buyer,
      items: [{ ...book, priceKes: 1 }, tee],
      delivery: { town: "Nakuru", address: "Test Street 1" },
    },
  })
).json();
assert.ok(order.reference, JSON.stringify(order));
assert.ok(order.totalKes >= 500 + 2 * 1200, `total was ${order.totalKes}`);
step(`order created at the real price (KSh ${order.totalKes})`);

const first = await (await go(`/api/checkout/status?reference=${order.reference}`)).json();
assert.equal(first.status, "pending");
assert.equal((await go("/api/ebooks/sample-book/page/1")).status, 401);
step("no access while payment is pending");

const paid = await waitFor(go, order.reference, "paid");
assert.equal(paid.emailSent, true);
step("payment confirmed");

const page = await go("/api/ebooks/sample-book/page/1");
assert.equal(page.status, 200);
assert.match(page.headers.get("cache-control"), /no-store/);
const mine = Buffer.from(await page.arrayBuffer());
assert.equal((await go("/api/ebooks/sample-book/page/999")).status, 404);
step("buyer can read immediately");

// A stranger who knows the reference gets nothing
const stranger = visitor();
await stranger(`/api/checkout/status?reference=${order.reference}`);
assert.equal((await stranger("/api/ebooks/sample-book/page/1")).status, 401);
step("knowing the order reference does not open the book");

// Email link on another device
const mail = await mailTo(email, /Open my book/);
assert.match(mail, new RegExp(`watermarked with your email \\(${email}\\)`));
const link = mail.match(/Open my book: (\S+)/)[1];
const phoneApp = visitor();
const enter = await phoneApp(new URL(link).pathname + new URL(link).search);
assert.equal(enter.status, 303);
assert.match(enter.headers.get("location"), /\/library\?book=sample-book$/);
const shelf = await (await phoneApp("/api/library")).json();
assert.deepEqual(shelf.books.map((b) => b.slug), ["sample-book"]);
assert.equal((await phoneApp("/api/ebooks/sample-book/page/2")).status, 200);
const tampered = link.replace(/t=(.{10})./, (_, start) => `t=${start}~`);
const bad = await visitor()(new URL(tampered).pathname + new URL(tampered).search);
assert.match(bad.headers.get("location"), /notice=expired/);
step("email link opens the library; an altered link does not");

// Watermark differs between readers
const other = visitor();
const otherEmail = `friend-${run}@example.com`;
const second = await (
  await other("/api/checkout", {
    json: { type: "cart", ...buyer, email: otherEmail, items: [book] },
  })
).json();
await waitFor(other, second.reference, "paid");
const theirs = Buffer.from(await (await other("/api/ebooks/sample-book/page/1")).arrayBuffer());
const raw = async (bytes) => sharp(bytes).removeAlpha().raw().toBuffer();
const [a, b] = await Promise.all([raw(mine), raw(theirs)]);
let different = 0;
for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) > 12) different++;
assert.ok(different > 5000, `only ${different} pixels differ`);
step("each copy carries its own watermark");

// Sign in with a code
const tablet = visitor();
assert.equal((await tablet("/api/library/code", { json: { email } })).status, 200);
const code = (await mailTo(email, /sign-in code/)).match(/\b(\d{6})\b/)[1];
const wrongCode = code === "000000" ? "000001" : "000000";
assert.equal((await tablet("/api/library/code", { method: "PUT", json: { email, code: wrongCode } })).status, 400);
assert.equal((await tablet("/api/library/code", { method: "PUT", json: { email, code } })).status, 200);
assert.equal((await (await tablet("/api/library")).json()).signedIn, true);
assert.equal((await visitor()("/api/library/code", { method: "PUT", json: { email, code } })).status, 400);
step("sign-in code works once");

// Cancelled payment
const cancel = visitor();
const cancelled = await (
  await cancel("/api/checkout", {
    json: { type: "cart", ...buyer, phone: phone.slice(0, 7) + "000", email: `no-${run}@example.com`, items: [book] },
  })
).json();
await waitFor(cancel, cancelled.reference, "failed");
assert.equal((await cancel("/api/ebooks/sample-book/page/1")).status, 401);
step("a cancelled payment gives no access");

// Limits use ten-minute windows, so allow for one starting during this run
const donation = { type: "donation", ...buyer, amountKes: 300 };
let refused = false;
for (let i = 0; i < 6 && !refused; i++) {
  refused = (await go("/api/checkout", { json: donation })).status === 429;
}
assert.ok(refused, "six prompts to one phone were all allowed");
step("one phone cannot be flooded with prompts");

// Donation
const giftPhone = `${phone.slice(0, -1)}7`;
const gift = await (await go("/api/checkout", { json: { ...donation, phone: giftPhone } })).json();
await waitFor(go, gift.reference, "paid");
await mailTo(email, /We have received your gift of KSh 300/);
step("donation received and thanked");

// Dashboard
assert.equal((await visitor()("/api/admin/records", { json: { action: "check", id: order.reference } })).status, 401);
if (PASSWORD) {
  const admin = visitor();
  assert.equal((await admin("/api/admin/login", { json: { password: "wrong" } })).status, 401);
  assert.equal((await admin("/api/admin/login", { json: { password: PASSWORD } })).status, 200);
  const dashboard = await (await admin("/admin")).text();
  assert.ok(dashboard.includes(order.reference));
  const delivered = await admin("/api/admin/records", { json: { action: "delivered", id: order.reference } });
  assert.equal(delivered.status, 200);

  const id = dashboard.match(
    new RegExp(`private\\.access\\.[a-f0-9]{40}(?=[^{}]*${email.replace(/\./g, "\\.")})`)
  )[0];
  assert.equal((await admin("/api/admin/records", { json: { action: "revoke", id } })).status, 200);
  assert.equal((await phoneApp("/api/ebooks/sample-book/page/3")).status, 403);
  assert.deepEqual((await (await phoneApp("/api/library")).json()).books, []);
  assert.equal((await admin("/api/admin/records", { json: { action: "restore", id } })).status, 200);
  assert.equal((await phoneApp("/api/ebooks/sample-book/page/3")).status, 200);
  step("dashboard can deliver, block and unblock");
} else {
  console.log("--  dashboard checks skipped (ADMIN_PASSWORD not set)");
}
console.log("\nEverything passed.");
