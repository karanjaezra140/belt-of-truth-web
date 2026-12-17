# Belt of Truth Mentorship

The website, bookshop, reading app and dashboard for Belt of Truth Mentorship.

## Try it now

You need [Node.js 22](https://nodejs.org).

```
npm install
npm run demo
```

Open http://localhost:3000. Demo mode has a sample book and sample products, pretends to be M-Pesa, and writes emails to `.demo/outbox` instead of sending them. No accounts or money involved. A phone number ending in `000` acts like a customer who cancels.

## Guides

| Guide | For |
| --- | --- |
| [Setup](docs/SETUP.md) | Connecting M-Pesa, email and the database, then going live |
| [Hosting](docs/HOSTING.md) | Where to run it and what it costs |
| [Dashboard guide](docs/ADMIN.md) | Daily work: orders, books, products, readers |
| [Adding content](docs/CONTENT.md) | Notifications, daily devotions, team and photos |
| [Architecture](docs/ARCHITECTURE.md) | Developers: how it works and why |
| [Android app](../belt-of-truth-app/README.md) | Building the APK |

## Commands

| Command | What it does |
| --- | --- |
| `npm run demo` | Runs everything with simulated payments |
| `npm run dev` | Runs with your real settings from `.env.local` |
| `npm run build`, then `npm start` | Production version |
| `npm test` | Tests prices, security tokens and data structures |
| `npm run test:shop` | Tests a full purchase against a running demo |
| `npm run lint`, `npm run typecheck` | Code checks |
| `npm run protect-records` | Finds records from the first version. Add `-- --apply` to move them to the protected area |
