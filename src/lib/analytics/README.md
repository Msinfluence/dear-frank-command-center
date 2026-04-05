# Analytics Module

First-party lightweight web analytics for Dear Frank. Tracks page views, traffic sources, UTM attribution, and referrers — without external dependencies.

## Tables

- `web_analytics_events` — Raw events (page views, clicks, custom events)
- `page_views_daily` — Materialized view of daily page view rollups

## Usage

### Server-side event tracking

```typescript
import { trackEvent, trackPageView } from "@/lib/analytics";

// Track a custom event
await trackEvent("cta_click", "/article/post-title", {
  userAgent: request.headers.get("user-agent"),
  ip: request.headers.get("x-forwarded-for"),
  referrer: request.headers.get("referer"),
  url: request.url,
}, {
  button_label: "Read more",
  target_path: "/resources",
});

// Track a page view with automatic header extraction
await trackPageView("/page", request);
```

### Querying analytics

```typescript
import {
  getPageViews,
  getTopReferrers,
  getTrafficSources,
  getUtmPerformance,
  getAnalyticsSummary,
} from "@/lib/analytics";

const summary = await getAnalyticsSummary("30d");
const topPages = await getPageViews("7d");
const sources = await getTrafficSources("30d");
const campaigns = await getUtmPerformance("30d");
```

### UTM utilities

```typescript
import {
  parseUtmFromUrl,
  appendUtm,
  buildCampaignUrl,
  DEAR_FRANK_CAMPAIGNS,
} from "@/lib/analytics";

// Parse UTM from URL
const utm = parseUtmFromUrl("https://frank.com?utm_source=instagram&utm_medium=stories");
// => { source: "instagram", medium: "stories", campaign: null, content: null }

// Build campaign URL
const url = buildCampaignUrl(
  "https://frank.com/resources",
  "IG_STORIES",
  "memorial_guide"
);
// => "https://frank.com/resources?utm_source=instagram&utm_medium=stories&utm_campaign=story_sticker&utm_content=memorial_guide"

// Presets available
DEAR_FRANK_CAMPAIGNS.IG_BIO;        // { source, medium: "bio", campaign: "profile_link" }
DEAR_FRANK_CAMPAIGNS.IG_STORIES;    // { source, medium: "stories", campaign: "story_sticker" }
DEAR_FRANK_CAMPAIGNS.IG_POSTS;      // { source, medium: "feed", campaign: "organic_post" }
DEAR_FRANK_CAMPAIGNS.IG_REELS;      // { source, medium: "reels", campaign: "reel_engagement" }
DEAR_FRANK_CAMPAIGNS.EMAIL_NEWSLETTER;
DEAR_FRANK_CAMPAIGNS.EMAIL_SEQUENCE;
```

## Architecture

- **`types.ts`** — Type definitions (UtmParams, AnalyticsEvent, etc.)
- **`utm.ts`** — UTM parsing, building, and Dear Frank campaign presets
- **`tracker.ts`** — Server-side event tracking with session ID generation from IP + user agent
- **`queries.ts`** — Data fetching and aggregation helpers
- **`index.ts`** — Barrel export

Session IDs are deterministic (hashed from IP + user agent) for consistent session grouping across requests.

## Notes

- No third-party analytics dependencies (GA, PostHog, etc.)
- Events fail silently to avoid breaking request handling
- Time ranges: "7d", "30d", "90d"
- All timestamp data is in UTC via `created_at` timestamptz
