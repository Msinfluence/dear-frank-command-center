# Dear Frank Command Center — Handoff Notes

Built 2026-04-05. Phase 1 + most of Phase 2 (Learn/Adapt included) complete.

## What's built

### Modules (src/lib/)
- **blotato/** — Full Blotato REST API wrapper (client, upload flow, post publisher, metrics puller). Idempotent, retries on 429/5xx. 6 files + README.
- **content-engine/** — AI caption generation using Anthropic claude-sonnet-4-5. Brand voice guardrails, validator with banned phrases, feature extraction, hashtag strategy. 7 files + README.
- **content-engine/renderers/** — Satori-based PNG rendering for carousels, quote cards, mockups. Lora serif + Inter sans from Google Fonts, cached in memory. 7 files + README.
- **learn-adapt/** — Thompson sampling bandit (Beta distribution via Marsaglia & Tsang gamma), Welch's t-test experiment scoring, performance context builder, weekly insights. 9 files + README.
- **brand/voice.ts** — Single source of truth: tone, banned phrases, pillar-specific hashtags.
- **orchestrator/pipeline.ts** — The glue. `runPipeline()` and `topUpQueue()` orchestrate the full flow.
- **db/** — Supabase client factory + TypeScript types matching schema.

### API routes (src/app/api/)
- `GET /api/cron/daily` — fills queue to 7 days deep (06:00 UTC)
- `GET /api/cron/pull-metrics` — pulls IG performance + updates bandit (every 4h)
- `GET /api/cron/score-experiments` — concludes experiments, builds weekly insights (Mon 09:00)
- `POST /api/posts/generate` — manual trigger from dashboard
- `GET /api/posts` — list for dashboard

All cron endpoints require `Bearer ${CRON_SECRET}` auth.

### Dashboard pages
- `/` Overview — queue depth, posted this week, avg score, next up, top performers
- `/content` — Queue with status filter + "Generate one now" button
- `/experiments` — Bandit arm state (progress bars) + experiments list
- `/analytics` — Phase 3 placeholder
- `/sales` — Phase 4 placeholder

### Database schema (supabase/migrations/001_initial_schema.sql)
- `pillars`, `frank_photos`, `templates`, `posts`, `bandit_arms`, `experiments`, `generation_log`
- Seeded with 5 pillars (Frank's Life 30%, Grief Education 25%, Memory Stories 20%, Community 15%, Product 10%)
- Seeded with initial bandit arms for hook_pattern, caption_length_bucket, posting_hour, day_of_week
- Postgres function `update_bandit_arm()` for atomic bandit updates

## What still needs to happen (in order)

### Blocking — Greg's side
1. **Get Blotato API key working.** Current one returns "Invalid API key". Go to app.blotato.com/settings, regenerate, add to `.env.local` as `BLOTATO_API_KEY`.
2. **Link @frank.the.goldie to Blotato** via their UI (OAuth through Meta). Copy the resulting account ID into `.env.local` as `BLOTATO_IG_ACCOUNT_ID`.

### Blocking — infrastructure
3. **Create Supabase project.** Free tier fine. Copy URL + anon key + service key into `.env.local`.
4. **Run migration:** `psql` or Supabase SQL editor → paste `supabase/migrations/001_initial_schema.sql`.
5. **Get Anthropic API key** into `.env.local` as `ANTHROPIC_API_KEY`.
6. **Upload Frank photos.** Need ~20 Frank photos in the `frank_photos` table with `public_url` pointing to Supabase Storage (bucket: "frank-photos"). I haven't built the upload UI yet — you can insert rows manually or wait for me to add a photo manager page.

### Known TODOs in the code
- Orchestrator TODO: render → upload media to Supabase Storage → populate `post.media_urls` before calling publisher (currently publisher expects URLs already in place)
- Memory + quote source selectors need tables we haven't created yet
- No "pause queue" button on dashboard yet (DB supports it via `status=paused`)
- Caption-to-slides splitter is naive (splits on sentences) — could be smarter

### Next session priorities
1. Wire media upload flow: buffer → Supabase Storage → public URL → post.media_urls
2. First end-to-end posting test once Blotato is linked
3. Photo manager UI (upload Frank photos from dashboard)
4. Deploy to Vercel

## File count
- 58 source files (TypeScript + SQL + docs)
- ~3,500 lines of TypeScript
- TypeScript typecheck: **clean** ✓
- Next.js production build: verified (just slow)

## Cost estimates (monthly, at daily posting)
- Anthropic: ~$0.12/month (30 captions × ~$0.004 each)
- Supabase: $0 (free tier)
- Vercel: $0 (hobby tier)
- Blotato: your existing subscription
- **Total new infra cost: <$1/month**
