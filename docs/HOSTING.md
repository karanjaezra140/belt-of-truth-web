# Hosting

**Recommendation: Render Starter at $7 a month, with Cloudflare's free plan in front.** It needs no server skills, and it stays on all the time, which matters because the site keeps popular book pages in memory.

Prices below were checked on 14 December 2026 and can change.

## What to pay for

| Service | Job | Cost |
| --- | --- | --- |
| Render Starter | Runs the website | $7 a month |
| Cloudflare Free | Faster pages, protection from attacks | Free |
| Sanity Free | Content, orders, book pages | Free up to 10,000 records and 100 GB a month |
| Resend Free | Emails | Free up to 3,000 a month, 100 a day |
| Paystack | M-Pesa and cards | 1.5% on M-Pesa, 2.9% on local cards, 3.8% on foreign cards |
| Domain name | Your address | Paid yearly; depends on the name and seller |

A KSh 500 book paid by M-Pesa costs KSh 7.50 in fees.

## Other hosts

| Host | From | Choose it if |
| --- | --- | --- |
| Railway Hobby | $5 a month, including $5 of use | You want the lowest starting price and can watch your usage |
| **Render Starter** | **$7 a month, 512 MB memory** | **You want a fixed price and no server work** |
| Hetzner server | 5.49 euros a month before VAT | You have someone who can look after a Linux server. Most power for the money |
| Vercel Pro | $20 a month per person | You want the Next.js makers' own service. Each server's memory is short-lived, so the book page cache helps less |

Avoid free plans that sleep when nobody visits. M-Pesa confirmations can arrive while the site is waking up.

## Update the site on Vercel

The site is on Vercel at https://belt-of-truth-web.vercel.app. Vercel publishes whatever reaches the `main` branch of the GitHub repository. Any other branch gets a private test address first.

1. Send the new version to a branch other than `main`.
2. In Vercel, open the project, then Settings, Environment Variables. Keep everything already there and add `BOOK_ENCRYPTION_KEY` ([how to make one](SETUP.md)). Keep a copy somewhere safe.
3. Open the test address Vercel gives the branch. Check the pages, and make one small payment.
4. Merge the branch into `main`. The live site updates in about two minutes.

If something goes wrong: Vercel, Deployments, choose the previous one, then **Instant Rollback**.

Vercel's free Hobby plan is for personal, non-commercial use. A site that sells books needs Pro, or one of the cheaper hosts above.

## Put it on Render

1. Put the `belt-of-truth-web` folder in a private GitHub repository. `.env.local` is left out automatically. Never add it.
2. On https://render.com choose New, Web Service, and pick the repository. Render finds the `Dockerfile`.
3. Choose the Starter plan and the region closest to Kenya (Frankfurt at the time of writing).
4. Add every variable from `.env.local.example` that you use. The ones starting with `NEXT_PUBLIC_` are built into the pages, so redeploy after changing them.
5. Deploy, and open the address Render gives you.
6. Add your domain under Settings, Custom Domains, then set `NEXT_PUBLIC_SITE_URL` to it and redeploy.

Railway works the same way. On a Hetzner server, run the same `Dockerfile` behind Caddy or Nginx for HTTPS.

## Cloudflare

Add the domain to Cloudflare's free plan and keep the orange cloud on. Use SSL mode "Full (strict)". Do not add a rule that caches everything: pages under `/api`, `/admin` and `/library` must never be cached.

## How much traffic it handles

Measured on 16 December 2026 with one production server on a Windows laptop, 200 visitors loading pages non-stop, and no Cloudflare:

| Page | Pages per second | Typical wait |
| --- | --- | --- |
| Home | 318 | 0.6 s |
| Shop | 565 | 0.3 s |
| Library | 1,097 | 0.2 s |

There were no errors, and memory was about 200 MB afterwards. A small rented server is slower than a laptop, so expect less from it. Book pages and payments were not part of this test.

## When you grow

| Sign | Do this |
| --- | --- |
| Close to 100 emails a day | Upgrade Resend |
| Memory often above 80% | Next Render size up |
| One server is not enough | Run two or more, and set the two `UPSTASH_` variables so request limits are shared. Nothing else changes |
| Close to 10,000 Sanity records | Each order, reader, message and book page is one record. Export and delete old ones, or move up a plan |
