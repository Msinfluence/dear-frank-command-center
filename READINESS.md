# Dear Frank Command Center — Deployment Readiness

Status as of 2026-04-05. Code is scaffolded and typecheck clean across all 4 phases. Nothing is live yet — this doc lists exactly what's needed to flip from scaffolding to production.

## 1. Accounts & credentials to gather

### Supabase (required before deploy)
- Create project at supabase.com (region: London / eu-west-2)
- Run migrations in order: `001_initial_schema.sql`, `002_storage_buckets.sql`, `003_web_analytics.sql`, `004_sales.sql`
- Grab from Project Settings → API:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (server-side only, never expose)

### Anthropic (required for caption generation)
- Get key from console.anthropic.com → API Keys
- `ANTHROPIC_API_KEY`

### Blotato (required for auto-posting — currently blocked)
- Finish Google Workspace setup → link IG to Blotato
- Regenerate API key at app.blotato.com/settings (existing one reads invalid)
- `BLOTATO_API_KEY`
- After linking, note the IG account ID (call `blotato_list_accounts`) → `BLOTATO_IG_ACCOUNT_ID`

### Vercel Cron
- Generate a random secret, e.g. `openssl rand -hex 32`
- `CRON_SECRET` — used as Bearer token on the 3 cron routes

### Stripe (not blocking — sales tracker works in stub mode until ready)
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PUBLISHABLE_KEY` (if building checkout UI)
- Install with `npm install stripe` then remove TODO stubs in `src/lib/sales/stripe-client.ts`

## 2. Env vars (for Vercel project settings)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
BLOTATO_API_KEY=
BLOTATO_IG_ACCOUNT_ID=
CRON_SECRET=
# Optional, Phase 4:
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

## 3. Seed data before first auto-post

- Upload 20–30 Frank photos via `/photos` page (drag-drop, add tags)
- Review the 5 seeded pillars on `/pillars` (or directly in Supabase) — adjust weights if wanted
- Check the seeded bandit arms in the `bandit_arms` table
- First 10–15 posts will be exploration (bandit learning); quality stabilises after ~20 posts

## 4. Deployment order

1. Supabase project + run 4 migrations
2. Push repo to GitHub
3. `vercel link` + set env vars in Vercel dashboard
4. First deploy → verify build
5. Manually hit `/api/cron/daily` with Bearer token to generate first post (will save to DB as draft)
6. Review the draft on `/content`, edit if needed, toggle auto-post on
7. Once Blotato is live, unpause the queue → first real IG post goes out

## 5. Smoke tests (run after deploy)

- Visit `/` — overview loads, no errors in console
- Visit `/content` — queue renders (likely empty)
- Visit `/photos` — upload one photo, confirm it appears
- `POST /api/posts/generate` with a valid payload — returns post ID, renders media, stored in bucket
- `GET /api/analytics/summary?range=7d` — returns zeros (no data yet, but no 500)
- Check Vercel cron dashboard — 3 schedules visible

## 6. Known TODOs in code

- `src/lib/sales/stripe-client.ts` — swap dynamic-import stub for real Stripe SDK
- `src/lib/sales/checkout.ts` — replace placeholder URL with real `stripe.checkout.sessions.create()`
- `src/lib/sales/webhooks.ts` — verify signature with real Stripe SDK
- `/sales` checkout success + cancel pages don't exist yet
- No email receipts yet (will need Resend or similar)
- No test suite yet — first priority after Blotato is wired

## 7. Unblockers needed from you

- [ ] Google Workspace resolution
- [ ] Blotato API key regenerated
- [ ] Blotato → IG @frank.the.goldie linked
- [ ] Supabase project created (can be done in parallel)
- [ ] Anthropic API key
- [ ] ~20 Frank photos to upload

Once those are in hand, end-to-end is ~30 mins of config + smoke testing.
