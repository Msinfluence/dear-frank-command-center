# Blotato Integration Module

Complete integration layer for pushing Dear Frank posts to Instagram via [Blotato](https://blotato.com), a social media scheduling API.

## Setup

### Environment Variables

Add to `.env.local`:

```bash
BLOTATO_API_KEY=your_blotato_api_key_here
```

Get your API key from the [Blotato dashboard](https://my.blotato.com/settings/api).

### Instagram Account Linking

Before you can post, link your Instagram account (@frank.the.goldie) to Blotato:

1. Visit [Blotato Accounts](https://my.blotato.com/accounts)
2. Click "Connect Instagram"
3. Authorize the @frank.the.goldie account via Instagram's OAuth flow
4. Copy the resulting **Account ID** and store it (you'll need it when publishing)

Once linked, you'll have an Instagram account in Blotato with a unique `account_id` (example: `ig_abc123def456`).

## API Overview

### `BlotatoClient` — Low-level HTTP client

Wraps Blotato's REST API with auth, retries, and type safety.

```typescript
import { BlotatoClient } from '@/lib/blotato';

const client = new BlotatoClient(process.env.BLOTATO_API_KEY);

// List connected Instagram accounts
const accounts = await client.listAccounts('instagram');
// Returns: [{ id: 'ig_abc123', platform: 'instagram', username: 'frank.the.goldie', ... }]

// Check API key validity
const user = await client.getUser();
```

**All methods include:**
- Exponential backoff retry (3 attempts) for 429 and 5xx errors
- Throws `BlotatoError` with status code + response body on failure
- Full TypeScript typing

### `uploadMediaFromUrl(client, publicUrl)` — Register public URLs

Registers a publicly-accessible image URL with Blotato for posting.

```typescript
import { uploadMediaFromUrl } from '@/lib/blotato';

const blotatoMediaUrl = await uploadMediaFromUrl(
  client,
  'https://example.com/image.png'
);
// Returns: Blotato's cached copy URL
```

### `uploadMediaFromBuffer(client, buffer, mimeType)` — Direct S3 upload

Uploads a local image buffer (e.g., rendered carousel) directly to Blotato's S3.

```typescript
import { uploadMediaFromBuffer } from '@/lib/blotato';

const blotatoMediaUrl = await uploadMediaFromBuffer(
  client,
  pngBuffer,
  'image/png'
);
```

### `publishPostToInstagram(post, igAccountId)` — High-level publishing

Main entry point. Takes a `Post` record, uploads all local assets, and publishes to Instagram.

**Features:**
- Idempotent: safe to call multiple times (checks for existing `blotato_post_id`)
- Handles both immediate and scheduled posts
- Combines caption + hashtags in Instagram format
- Uploads local rendered images automatically
- Returns Blotato post & schedule IDs for tracking

```typescript
import { publishPostToInstagram } from '@/lib/blotato';

const post = await db.posts.findOne(postId);
const result = await publishPostToInstagram(post, 'ig_abc123def456');

// Returns: { blotato_post_id: 'post_xyz789', blotato_schedule_id?: 'sched_...' }
// Save these to the Post record for later tracking
```

**For scheduled posts:** Set `post.scheduled_for` to an ISO 8601 timestamp. Blotato will queue it.

### `pullMetricsForPost(client, blotatoPostId)` — Fetch engagement metrics

Retrieves Instagram engagement metrics (available ~48h after posting).

```typescript
import { pullMetricsForPost } from '@/lib/blotato';

const metrics = await pullMetricsForPost(client, post.blotato_post_id);
// Returns: { reach, impressions, likes, saves, comments, shares, profile_visits, link_clicks }
// or null if metrics not yet available
```

## Error Handling

All external calls throw `BlotatoError`:

```typescript
import { BlotatoError } from '@/lib/blotato';

try {
  await publishPostToInstagram(post, igAccountId);
} catch (err) {
  if (err instanceof BlotatoError) {
    console.error(`HTTP ${err.status}:`, err.body);
  }
}
```

## Integration with Content Engine

Typical flow:

```typescript
import { publishPostToInstagram } from '@/lib/blotato';
import { getServerClient } from '@/lib/db/client';

// 1. Content engine generates a Post record (draft)
const post = await db.posts.create({
  caption: 'Frank's golden hour...',
  hashtags: ['#goldretrievers', '#frankthegoldie'],
  media_urls: [],
  local_assets: {
    rendered_image: {
      type: 'buffer',
      data: base64PngString,
      mime_type: 'image/png'
    }
  },
  scheduled_for: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 1 week from now
});

// 2. When ready to publish, call the publisher
const publishResult = await publishPostToInstagram(post, IG_ACCOUNT_ID);

// 3. Update the Post record with Blotato IDs
await db.posts.update(post.id, {
  blotato_post_id: publishResult.blotato_post_id,
  blotato_schedule_id: publishResult.blotato_schedule_id,
  status: publishResult.blotato_schedule_id ? 'scheduled' : 'posted'
});

// 4. Later, pull metrics (after 48h)
const metrics = await pullMetricsForPost(client, post.blotato_post_id);
await db.posts.update(post.id, {
  metrics,
  performance_score: calculateScore(metrics)
});
```

## Local Assets Format

The `post.local_assets` field supports:

```typescript
{
  // From presigned S3 upload (e.g. rendered carousels)
  rendered_carousel: {
    type: 'buffer',
    data: 'iVBORw0KGgoAAAANSUhEUgAAA...',  // base64
    mime_type: 'image/png'
  },

  // From public URL (e.g. frank_photos, external sources)
  frank_photo: {
    type: 'url',
    url: 'https://storage.googleapis.com/frank-photos/sunset.jpg'
  }
}
```

Unrecognized formats are skipped with a warning.

## API Assumptions

This module makes educated assumptions about Blotato's API structure based on standard social posting patterns:

1. **Source polling:** Creates a source, polls until `status === 'ready'`
2. **Presigned uploads:** S3 URL + public redirect after PUT
3. **Post creation:** Returns `id` and optional `schedule_id`
4. **Metrics:** Available in `getPostStatus().metrics` after delay
5. **Account filtering:** `listAccounts(platform)` filters by platform name

If Blotato's actual API differs, adjust the method signatures in `client.ts` accordingly.

## Logging

All operations are logged via the `logger` utility with structured context:

```
[2026-04-05T12:34:56.789Z] [INFO] Post created on Blotato { postId: '...', blotatoPostId: '...' }
```

For local debugging, set `NODE_ENV=development` to see debug logs.

## Troubleshooting

**Invalid API key:**
```
Error: BLOTATO_API_KEY environment variable is not set
```
→ Add `BLOTATO_API_KEY` to `.env.local`

**Account not found:**
```
BlotatoError: HTTP 404
```
→ Verify the IG account is linked in Blotato UI and use the correct `account_id`

**Media upload timeout:**
```
BlotatoError: HTTP 408 Media source polling timeout
```
→ Check URL is publicly accessible and image is valid

**Metrics unavailable:**
```
metrics = null
```
→ Wait 48+ hours after posting. Blotato caches Instagram's data with a delay.
