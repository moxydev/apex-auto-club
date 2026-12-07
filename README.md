# APEX AUTO CLUB — *Win big. Drive different.*

A premium UK car prize competition platform built with **Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Supabase (Postgres + Auth + Storage) and Stripe Checkout**.

> ⚠️ **Do not take real payments until you have completed every item in [`docs/LAUNCH_CHECKLIST.md`](docs/LAUNCH_CHECKLIST.md).** The code blocks live Stripe keys until an owner records an independent legal review and turns on the live switches in **Admin → Settings & legal**.

---

## What's included

| Area | Highlights |
|---|---|
| **Public site** | Home, All competitions (filters/sort/search), Individual competition (gallery, specs, countdown, progress, entry panel), How it works, Winners + published draw records, About, Contact, FAQs, Free entry, Responsible participation, Terms, Privacy, Cookies, Refunds, 404/error pages |
| **Entry journey** | Pick quantity → total → (skill model only) qualifying question → free entry route shown prominently → basket → server-verified checkout → Stripe → confirmation page + email → entry numbers in account |
| **Accounts** | Register (age + region checks), login, password reset, dashboard: entries & numbers, order history, previous competitions, winner announcements, personal details, settings, referral link |
| **Checkout** | Prices re-calculated on the server, per-person and total caps enforced, discount codes, referral attribution, Stripe hosted payment page (no card data touches your server), signed webhook, idempotent entry allocation in the database |
| **Admin** | Role-based (support / manager / owner). Overview & launch readiness, competitions CRUD with photo upload, postal free-entry recorder, orders & Stripe refunds, customers & roles, 5-step audited winner selection, winners & reviews (consent enforced), marketing (discounts, banner, referrals, newsletter), messages, settings & legal switches, CSV exports |
| **Transparency** | Append-only draw audit log (enforced by a DB trigger), public draw records, no automatic winner picking |
| **Marketing** | Newsletter (explicit consent), promo banner, referral links `/?ref=CODE`, discount codes, Open Graph/SEO per competition, sitemap, robots, JSON-LD, abandoned-basket reminders (opted-in users only, one per basket) |
| **Security** | Row Level Security on every table, server-only service key, Zod validation, rate limiting, honeypots, security headers, CSV-injection-safe exports |

**Demo mode:** with no Supabase keys the site runs read-only using clearly labelled demo competitions, so you can see the design immediately.

---

## 1. Running the website locally

**Requirements:** Node.js 18.18+ (20 LTS recommended).

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Without keys you'll see **demo mode** (browsing works; sign-in, checkout and admin are disabled).

### Connect the database (Supabase)

1. Create a free project at https://supabase.com (choose the **London (eu-west-2)** region).
2. **SQL Editor → New query** → paste all of `supabase/migrations/0001_init.sql` → **Run**.
3. Optional demo data: paste `supabase/seed.sql` → **Run**. (Six labelled demo cars + two labelled example winner cards.)
4. **Project Settings → API**: copy *Project URL*, *anon public* key and *service_role* key into `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...   # server only — never share
   ```
5. **Authentication → URL Configuration**: Site URL `http://localhost:3000`; add redirect URL `http://localhost:3000/auth/callback`.
6. Restart `npm run dev`.

### Create your admin account

1. Register on the site at `/account/register` and confirm your email.
2. In Supabase **SQL Editor** run (with your email):
   ```sql
   update public.profiles set role = 'owner' where email = 'you@example.com';
   ```
3. Sign out and in again — an **Admin** link appears in the header. From then on you can promote other staff in **Admin → Customers**.

Roles: `support` (read-only staff), `manager` (competitions, orders, refunds, draws, winners, marketing), `owner` (everything, incl. settings, roles, deletions).

---

## 2. Deploying online (Vercel — recommended)

1. Push this folder to a **private** GitHub repository.
2. At https://vercel.com → **Add New → Project** → import the repo (framework auto-detected).
3. **Settings → Environment Variables**: add every variable from `.env.example` (use your production URL for `NEXT_PUBLIC_SITE_URL`; generate a long random `CRON_SECRET`).
4. **Deploy.** `vercel.json` already schedules the daily abandoned-basket job (10:00 UTC — Vercel Hobby allows one run per day; on Pro you can change it to hourly: `0 * * * *`); Vercel sends `CRON_SECRET` automatically.
5. In Supabase **Authentication → URL Configuration**, set Site URL to your live URL and add `https://yourdomain.co.uk/auth/callback`.
6. In Supabase **Authentication → Email**, set up custom SMTP (e.g. Resend) for branded auth emails — the built-in sender is heavily rate-limited.

Other hosts (Netlify, Render, a VPS with `npm run build && npm start`) also work; schedule `GET /api/cron/abandoned-baskets` daily (or hourly) with header `Authorization: Bearer <CRON_SECRET>`.

---

## 3. Connecting your domain

1. Buy a `.co.uk` / `.com` from any registrar (Namecheap, 123-reg, Cloudflare…).
2. Vercel → Project → **Settings → Domains** → add `apexautoclub.co.uk` and `www.apexautoclub.co.uk`.
3. At your registrar, create the DNS records Vercel shows (normally an **A** record `@ → 76.76.21.21` and a **CNAME** `www → cname.vercel-dns.com`). HTTPS is issued automatically.
4. Update `NEXT_PUBLIC_SITE_URL`, Supabase auth URLs, and the Stripe webhook URL to the new domain, then redeploy.
5. For email: verify the domain in Resend (adds SPF/DKIM DNS records) and set `EMAIL_FROM`.

---

## 4. Connecting Stripe

**Test mode first (safe):**

1. Create an account at https://stripe.com, stay in **Test mode**.
2. **Developers → API keys**: put `sk_test_…` in `STRIPE_SECRET_KEY` and `pk_test_…` in `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
3. Local webhooks: install the Stripe CLI, then
   ```bash
   stripe login
   npm run stripe:listen       # prints whsec_… → put it in STRIPE_WEBHOOK_SECRET, restart dev
   ```
4. Buy entries with card **4242 4242 4242 4242**, any future date, any CVC. Orders are marked *test*.

**Production webhook:** Stripe → **Developers → Webhooks → Add endpoint** → `https://yourdomain.co.uk/api/stripe/webhook`, events:
`checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.

**Going live:** Prize competitions are a restricted category for many payment providers. Get **written approval** from Stripe (or another provider such as a specialist high-risk acquirer) *before* swapping in `sk_live_` keys. The provider is isolated in `src/lib/stripe.ts`, `src/app/api/checkout/route.ts` and `src/app/api/stripe/webhook/route.ts` if you need to switch. Live keys are refused unless **Admin → Settings** shows a recorded legal review, *Paid entries enabled* and *Payment provider approved*.

---

## 5. Managing competitions

**Create:** Admin → Competitions → **New competition**. Fill in vehicle, specs, prize value, cash alternative, entry price, max entries, max per person, open/close dates (entered in your local time, stored in UTC), public winner-selection method, and (if using the skill model) a question with the correct answer. Save as **draft**.

**Photos:** open the competition → *Vehicle photographs* → upload (JPG/PNG/WebP up to 8 MB). Reorder with ← →; the first is the cover. Until photos exist the site shows a stylised illustration labelled as such.

**Go live:** set status to **live**. It shows on the site immediately; it auto-displays as *sold out* at the cap and *closed* after the closing time.

**Free postal entries:** open the competition → *Record a free postal entry* on the day each card arrives. It gets the next entry number, links to the customer's account if the email matches, and counts toward caps.

**Monitor:** entries sold and paid revenue (live vs test) per competition; Orders page for every payment; CSV exports of entries, orders, customers and subscribers.

**Refunds:** Admin → Orders → open order → *Issue refund* (full or partial, via Stripe) — entries can be removed from the draw automatically. Refunds made in the Stripe dashboard are synced by webhook.

**Winner selection (Admin → Winner selection):**
1. *Confirm closure* — locks the competition and records the entry count.
2. *Verify eligibility* — shows excluded entries; download the anonymised eligible list for your adjudicator/RNG.
3. *Record method* — method, observer, schedule, live-stream link.
4. *Record winning entry* — enter the number produced by **your approved external process** (the system never generates it), plus draw time and evidence link. Ineligible numbers are rejected and logged.
5. *Publish* — publishes the draw record + public audit trail, marks the car *drawn*, and creates an **unpublished** winner record.

Then in **Winners & reviews** add the photo, video link and caption, tick *consent recorded*, and publish. The database refuses to publish a winner without consent, or a review that isn't verified and consented.

**Before launch:** delete the demo competitions (owner → Danger zone) and the two example winner cards.

---

## 6. Things that need legal or business approval before launch

See **[`docs/LAUNCH_CHECKLIST.md`](docs/LAUNCH_CHECKLIST.md)** for the full list.

---

## Project structure

```
src/
  app/                    Pages (App Router) and API routes
    admin/                Admin dashboard (role-protected) + server actions
    account/              Login, register, reset, dashboard + server actions
    api/                  checkout, stripe/webhook, newsletter, contact, basket, cron, admin/export
    competitions/         List + [slug] detail
  components/             UI (Header, Footer, CarArt, CompetitionCard, EntryPanel, forms, admin/…)
  lib/                    config, data access, auth, validation (zod), stripe, email, orders
  data/demo-competitions.json   Demo data (used in demo mode and to generate seed.sql)
supabase/
  migrations/0001_init.sql      Schema, RLS policies, functions, storage bucket
  seed.sql                      Labelled demo data (regenerate: node scripts/generate-seed.mjs)
docs/LAUNCH_CHECKLIST.md
```

## Environment variables

All documented in [`.env.example`](.env.example). Only `NEXT_PUBLIC_*` values reach the browser.

## Notes & limits

- Rate limiting is in-memory per server instance; for heavy traffic use a shared store (e.g. Upstash Redis).
- Entry numbers are sequential per competition and allocated atomically in Postgres after payment is verified.
- Social integration = links + rich share previews. Embedding live Instagram/TikTok feeds needs each platform's API app review; add later if wanted.
- Analytics/marketing pixels are deliberately not installed; load them only when `apex_cookie_consent=all`.
