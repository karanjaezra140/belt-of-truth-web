# Setup and launch

Do these in order. Settings go into `.env.local` on your computer, and into the "Environment variables" page of your host. Copy `.env.local.example` to start.

## 1. Protect the old records (do this first)

This moves records made by the first version of the site into the protected area the new version uses.

1. Go to https://www.sanity.io/manage, open the project, then API, then Tokens. Create a token with **Editor** permission.
2. Put it in `.env.local` as `SANITY_API_TOKEN`.
3. Run `npm run protect-records` to see what needs moving.
4. Run `npm run protect-records -- --apply` to move them.

It should end by saying a visitor can now read 0.

## 2. Secrets

Make a different value for each of `EBOOK_SESSION_SECRET`, `BOOK_ENCRYPTION_KEY` and `ADMIN_SESSION_SECRET`:

```
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Choose a long `ADMIN_PASSWORD`. Save `BOOK_ENCRYPTION_KEY` somewhere safe. If it is lost, every book has to be uploaded again.

## 3. M-Pesa through Safaricom

This is how the first website took payments, and it uses the same settings: `MPESA_ENV`, `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_TILL_NUMBER`, `MPESA_PASSKEY` and `MPESA_TRANSACTION_TYPE`. `NEXT_PUBLIC_MPESA_TILL_ENABLED` is no longer used.

**Check `MPESA_ENV` before you sell.** `sandbox` is Safaricom's test system: it asks for a PIN and the buyer gets the book, but you do not receive the money. To be paid, apply to go live at https://developer.safaricom.co.ke, then enter the live keys and set it to `production`. The dashboard shows a warning while it is in test mode.

`NEXT_PUBLIC_SITE_URL` must be the real address, because Safaricom reports payments to it.

Skip step 4 if you do not need cards.

## 4. Paystack (for cards)

Card payment stays hidden until this is done. If the Safaricom settings are empty, Paystack handles M-Pesa too.

1. Create a Kenyan business account at https://paystack.com and finish its verification.
2. Check that M-Pesa is on under Settings, Preferences.
3. Copy the **test** secret key (`sk_test_...`) into `PAYSTACK_SECRET_KEY`.
4. Set the webhook address to `https://your-domain.org/api/paystack/webhook`.
5. Buy a book using Paystack's test M-Pesa number, `0710 000 000`.
6. When it works, change to the **live** key (`sk_live_...`) and set the same webhook on the live side.
7. Buy one book with your own phone and real money before telling anyone.

## 5. Email

1. Create an account at https://resend.com, add your domain and copy its DNS records to your domain provider. Without this, Resend only delivers to your own address.
2. Set `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` (an address on that domain) and `CONTACT_INBOX_EMAIL` (where you want new orders sent).

## 6. Put it online

Follow [HOSTING.md](HOSTING.md). Set `NEXT_PUBLIC_SITE_URL` to the real address, because links in emails use it.

## 7. Content

In the dashboard (`/admin`):

- **Upload the book PDF again.** The new upload stores it as locked pages and deletes the old file.
- Add the shop products.

In the editor (`/studio`):

- Check the book price. It is KSh 1 at the moment, which looks like a test price. Its description says only "Kindly read".
- Site Settings: contact email and delivery fee. WhatsApp uses +254 142 699579 unless you enter a different number here.
- Your team, first notification and any devotions of your own ([guide](CONTENT.md)). Read through the 31 built-in devotions in `lib/devotions.ts` first.
- Larger focus area photos. The current ones are about 285 pixels wide and look soft.

## Before launch

- [ ] `npm run protect-records` shows 0 everywhere
- [ ] Real M-Pesa purchase: prompt, payment, email, reading, all work
- [ ] The email arrives in Gmail's inbox, not spam
- [ ] Watermark shows the buyer's email
- [ ] Book price and delivery fee are right
- [ ] A privacy notice is published. The site stores names, emails, phone numbers and addresses, so check what Kenya's Data Protection Act asks of you
- [ ] Android app tested on a real phone ([steps](../../belt-of-truth-app/README.md))
