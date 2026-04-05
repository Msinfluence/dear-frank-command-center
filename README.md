# Dear Frank — Command Center

Private ops dashboard for the Dear Frank Instagram account (@frank.the.goldie) and related metrics.

## What it does

Four modules on one dashboard:

1. **Content Engine** — Auto-generates + schedules 1 IG post/day via Blotato. Frank photos, grief carousels, memory stories, quote cards, product mockups. AI-written captions in Dear Frank brand voice.
2. **Learn/Adapt** — Thompson sampling bandit tracks which features (hook pattern, caption length, posting hour, day) perform best. Shifts future generation toward winners. Runs A/B experiments automatically.
3. **Web Analytics** *(Phase 3)* — Traffic, funnel, UTM attribution from IG → site.
4. **Sales** *(Phase 4)* — Stripe MRR/churn/LTV with cross-signal attribution back to IG posts.

## Stack

- Next.js 15 + React 19 + Tailwind
- Supabase (Postgres + Auth)
- Anthropic API (caption generation)
- Satori + Resvg (carousel/quote card rendering)
- Blotato API (IG scheduling + posting)
- Vercel Cron (daily top-up, 4-hourly metrics pull, weekly insights)
- Stripe (Phase 4)

## Setup

1. `npm install`
2. Copy `.env.example` → `.env.local` and fill in values
3. Create Supabase project, run migration: `supabase/migrations/001_initial_schema.sql`
4. In Blotato UI: link @frank.the.goldie, copy account ID to `BLOTATO_IG_ACCOUNT_ID`
5. `npm run dev`

## Folder structure

```
src/
  app/                   Next.js routes
    api/                 API endpoints
      cron/              Scheduled endpoints (daily, pull-metrics, score-experiments)
      posts/             Post management endpoints
    content/             Content queue UI
    experiments/         Bandit + experiments UI
    analytics/           (Phase 3)
    sales/               (Phase 4)
  lib/
    blotato/             Blotato API wrapper
    brand/               Brand voice guidelines
    content-engine/      AI caption generation
      renderers/         Satori visual renderers
    db/                  Supabase client + types
    learn-adapt/         Bandit + experiments + scoring
    orchestrator/        End-to-end pipeline
  components/
    dashboard/           Shared dashboard UI
```

## How the daily flow works

```
06:00 UTC → Cron /api/cron/daily
            → topUpQueue(7)
            → for each gap: runPipeline()
                1. selectPillar() — weighted by weekly target deficit
                2. pickContentType() — preferred for pillar
                3. bandit.recommendFeatures() — Thompson sampling
                4. experiment.assignVariant() — if any active
                5. performanceContext — tells AI what's working
                6. generateCaption() — Anthropic
                7. validateCaption() — brand voice guardrails
                8. renderForContentType() — Satori if needed
                9. publishPostToInstagram() — via Blotato
               10. save scheduled_for in DB

Every 4h → Cron /api/cron/pull-metrics
            → for each posted >48h ago without metrics:
                pullMetricsForPost() → updateArmsFromPost()
                → Thompson sampling posteriors updated

Monday 09:00 → Cron /api/cron/score-experiments
                → concludeExpiredExperiments() → weeklyInsights()
```

## Manually trigger a post

```bash
curl -X POST https://ops.dearfrank.co/api/posts/generate \
  -H "Content-Type: application/json" \
  -d '{"pillar_slug":"frank_life","content_type":"frank_photo"}'
```
