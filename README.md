# नया RATE

Multi-tenant SaaS: shops (admins) manage products, prices and customers, and send **today's rates** on WhatsApp.
The **owner** creates and controls admin accounts. Free stack: Next.js + **Neon** (PostgreSQL) free plan + Vercel free plan.

Change the product name in one place: `src/lib/config.ts` (`APP_NAME`).

## Setup (free)

1. Create a free project at neon.tech.
2. Neon → SQL Editor → paste and run `database/schema.sql` (fresh database).
   Already ran an older version? Run the missing files in `database/migrations/` in order (001_stores, 002_whatsapp_api, then 003_alerts_tags_limits). Existing data is kept.
3. Neon → Connection Details → copy the **pooled** connection string. Copy `.env.example` to `.env` and set `DATABASE_URL` (keep `sslmode=verify-full`) and `APP_ENCRYPTION_KEY` (generate: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`). Never lose or change the key: stored API tokens could no longer be decrypted.
4. `npm install`
5. Create the owner (asks for the password, hidden):
   `node --env-file=.env create-owner.mjs you@example.com "Your Name"`
6. `npm run dev` → http://localhost:3000 → log in at /login.

Deploy: push to GitHub → import in Vercel → add `DATABASE_URL`, `APP_ENCRYPTION_KEY` and `NEXT_PUBLIC_CONTACT_EMAIL` env vars.

## Demo data (optional)

`npm run demo:seed` creates 6 varied demo shops (13 stores in every state, products, customers, message history, enquiries, activity) so every screen has something to show.
`npm run demo:clear` removes all of it. Demo accounts cannot log in; use Owner -> Admins -> Reset password to log in as one.

## Speed notes

Every database round trip to Neon costs ~100 ms, so pages are written to use as few as possible (session + stores in one query, one query per page, `begin`+role+scope in one trip). For realistic speed locally use `npm run build && npm start` (`npm run dev` compiles each page on first visit). On the free Neon plan the database sleeps after ~5 minutes idle, so the first request after a pause is slower.

## Roles

| Role | Can |
|---|---|
| Owner | Approve/reject access enquiries, create/suspend/delete admins, reset passwords, **approve stores and set each store's service period** (default 30 days; set / add days / suspend), see activity log and counts. Cannot read admins' products/prices/customers. |
| Admin | Adds stores (they start as *pending*), then uses an approved store: products, prices, customers, send box, history. Sees the time left on each store. Sees only their own data. |

Forgot password: the owner resets it from Admins → Reset password (a one-time temporary password is shown and must be changed at first login).

## Stores and service period

- An admin can add stores, but a new store is **pending** and unusable until the owner approves it and sets the period.
- Each store has its own products, prices, customers and messages.
- When the period ends, the store stops working. This is enforced **in the database** (row-level security), not just in the UI. The owner can renew it (Set period / Add days) and everything comes back.
- Admins see the days/hours left in the header, on the dashboard and on the Stores page, with a warning in the last 5 days.

## Security design

- **Tenant + store isolation in the database (PostgreSQL RLS).** Every admin query runs in a transaction that switches to the low-privilege role `app_rls` and sets `app.tenant_id` / `app.store_id` from the validated session. A store is reachable only while it is approved and inside its service period. Policies allow only rows of that tenant, `tenant_id` is immutable, and inserts are checked. A code bug cannot leak another tenant's rows.
- `app_rls` has no access at all to `users`, `sessions`, `tenants`, `access_requests` or `audit_log`.
- **Own auth, hardened:** scrypt (N=2^15) password hashes, constant-time compare, equal timing for unknown emails, generic error message, account lock after 5 failures (15 min), per-IP limit, 7-day sessions stored hashed (SHA-256) in the DB, `__Host-` httpOnly Secure SameSite=Lax cookie, new token on every login, other sessions revoked on password change/reset, one-time temp passwords with forced change.
- Every server action re-checks role / suspended status in the DB (not just the layout). Origin check on actions is provided by Next.js.
- Strict CSP with per-request nonce, HSTS, X-Frame-Options, nosniff, Referrer/Permissions policies; all input validated with Zod; parameterised SQL only; React escapes output; `no-store` on private pages.
- No database client exists in the browser; the connection string is server-only.
- Only one owner row can exist (unique index).
- `npm audit`: 0 known vulnerabilities at build time. Re-run regularly.

Before going live: HTTPS only (Vercel does this), keep `DATABASE_URL` secret, enable Neon/Vercel/GitHub 2FA, and test with two admin accounts that neither can see the other's data.

## Sending messages (Send box)

Two methods, shown as tabs with a side panel that explains how to use each one:

1. **Broadcast** - always on, free. Copy/share the message, download all customers as a contacts file, and send once to your WhatsApp Business broadcast list.
2. **WhatsApp API** - locked until the admin connects their own WhatsApp Business Cloud API (Phone number ID + permanent token, optional approved template). The details are verified with Meta before saving; the token is stored encrypted (AES-256-GCM) and is never sent back to the browser. Once connected, one click sends privately to every selected customer (up to 250 per send) and History shows each person's delivered/failed status. Meta bills any message charges to the admin's own Meta account.

API sends go out in small batches of 20 (up to 1,000 customers per send) with live progress and a Cancel button, so every request stays far below free-hosting time limits. Each recipient is claimed before it is sent, so a repeated or overlapping request can never send the same message twice.

Without a template, WhatsApp only delivers to customers who messaged the number in the last 24 hours; a template (one variable, {{1}}) reaches everyone.

## Customer groups

Give customers tags such as "Wholesale" or "Retail" (Customers page, or a third CSV column: `name,phone,tags`, several tags separated by `;`). Filter the list by group, and on the Send box pick a whole group with one click.

## Alerts and reminders

Admins have a bell in the header and an Alerts page: sign-in from a new device, sign-in paused after wrong passwords, password changed, WhatsApp API connected/disconnected, and service-period reminders (7, 3 and 1 day left, and "ended"). The owner sees the security events in the Activity log under "Security". Alerts are in-app only (no email service is needed). A new device is recognised by browser + operating system.

## Owner usage dashboard

Owner → Usage: messages delivered and failed in the last 30 days, a 14-day chart, and a per-store breakdown (API connected, customers, products, last send). It counts API sends only; broadcast-list messages go out from the admin's own phone.

## Speed and free-tier friendliness

- Live updates poll fast only while you are active (2.5 s), slow down when idle (15 s, then 60 s), stop when the tab is hidden, and back off after errors.
- Visited admin and owner pages are kept in the browser for 20 s and show an instant skeleton while loading.
- Rate limits (login, contact form, password change, API connect and send) are stored in the database, so they hold across every server instance.

## Tests and CI

`npm test` runs the unit tests and the tenant-isolation tests. The isolation tests load the real `database/schema.sql` into an in-memory PostgreSQL (PGlite), so they are free and need no database account. `.github/workflows/ci.yml` runs type check, tests, a production build and a dependency audit on every push.
