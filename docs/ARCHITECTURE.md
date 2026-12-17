# Architecture

```mermaid
flowchart LR
  V[Visitor or app] --> CF[Cloudflare] --> N[Next.js server]
  N --> S[(Sanity: content and private records)]
  N <--> M[Safaricom: M-Pesa]
  N <--> P[Paystack: cards]
  N --> R[Resend: email]
  V -. photos .-> SC[Sanity image CDN]
```

One Next.js 16 server does everything. Public pages are built ahead of time and refreshed in the background, so most visits need no database work.

## Buying a book

```mermaid
sequenceDiagram
  participant B as Buyer
  participant W as Website
  participant P as Safaricom or Paystack
  B->>W: Checkout (item ids, email, phone)
  W->>W: Work out the price itself, save order as pending
  W->>P: Charge by M-Pesa
  P->>B: PIN prompt on the phone
  P->>W: Webhook: something happened
  W->>P: Verify this payment
  P->>W: Success, KES 500
  W->>W: Mark paid and give access, in one transaction
  W->>B: Email with a private link
```

Rules that keep money safe (`lib/orders.ts`):

- The browser sends item ids only. Prices always come from the server.
- M-Pesa goes straight to Safaricom (`lib/daraja.ts`) when its keys are set, otherwise through Paystack. Safaricom does not sign its messages, so each order gets its own secret callback address. If no message comes, the waiting screen asks Safaricom for the result.
- The Paystack webhook is treated as a hint. Only Paystack's Verify answer marks an order paid, and the amount and currency must match exactly.
- The webhook and the buyer's waiting screen run the same `settleOrder()`. Running it many times has the same result as once, because record ids come from the order reference and emails carry an idempotency key.
- If M-Pesa does not answer, the order stays pending instead of inviting a second payment.

## Protecting books

1. The admin's browser turns the PDF into page images. The PDF is never uploaded.
2. The server locks each page with AES-256-GCM. The stored files are useless without `BOOK_ENCRYPTION_KEY`.
3. For each reader, the server unlocks the page and draws their email into the picture (`lib/book-pages.ts`).
4. The app saves pages in its private storage, locked with a key the browser will not export (`lib/offline.ts`).

**Limits to be honest about.** No system can stop a photo taken with another phone. The Android app blocks screenshots, but a web browser cannot. A determined technical person can save pages they are allowed to see. The watermark is the real protection: every copy names its buyer.

The purchase email carries a private link instead of an attached PDF, because an attached file can be forwarded and could not be blocked later.

## Private data

The Sanity dataset is public, which is how its free plan works. Sanity never shows a record whose id contains a dot to someone without a token, so every order, message, reader, code and page uses an id starting with `private.` (`lib/store/types.ts`). **Never create a private record without that prefix.**

## Data structures and algorithms

| Where | Structure | Why |
| --- | --- | --- |
| `lib/store` | Records with computed ids | Finding an order or a reader's access is one direct lookup, however many exist |
| `lib/dsa/lru.ts` | Hash map in recently-used order, limited by bytes and age | O(1) reads, and memory cannot grow without limit |
| `lib/dsa/single-flight.ts` | Map of running work | 500 people opening the same page cause one download, not 500 |
| `lib/dsa/search-index.ts` | Inverted index with binary search | Search finds matching words in O(log n) without reading every item |
| `lib/dsa/pool.ts` | Shared queue with a fixed number of workers | Uploads and downloads run in parallel without flooding the phone or server |
| `lib/rate-limit.ts` | Fixed-window counters | O(1) check that stops floods of PIN prompts and password guesses |

## Daily devotion, notifications and team

Editors write all three in Sanity (`devotion`, `notice`, `teamMember`). The rules are small pure functions with tests.

- **Devotion** (`lib/devotions.ts`): a date with nothing written uses `day number % 31` to pick a built-in one. Pages are cached, so the server sends a few days and the browser picks today by Nairobi time.
- **Notifications** (`lib/notices.ts`): start and end times are checked whenever a page is rebuilt, at most once a minute. The bell remembers the newest one seen in the visitor's own browser, so no account is needed.
- **Team** (`lib/team.ts`): leadership positions always appear, filled or not.

## Where things are

| Folder | Contents |
| --- | --- |
| `app/(site)` | Public pages |
| `app/library` | The reading app |
| `app/admin` | Dashboard |
| `app/api` | Server endpoints |
| `components` | Interface parts |
| `lib` | Business logic |
| `sanity` | Content types for the editor |
| `public/sw.js` | Lets the library open without internet |
| `scripts`, `tests` | Maintenance and tests |
