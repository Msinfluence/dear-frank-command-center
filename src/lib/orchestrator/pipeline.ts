// The Pipeline: end-to-end daily content generation flow.
//
// Called by the daily cron or manually from the dashboard.
// Steps:
//   1. Ask bandit for feature recommendations
//   2. Pick pillar based on weekly mix target
//   3. Generate caption via AI with performance context
//   4. Render visual assets (if carousel/quote/mockup)
//   5. Create post record (status=draft)
//   6. Hand off to Blotato for scheduling
//   7. Update post with blotato IDs, status=scheduled
//
// Everything is idempotent and transactional where possible.

import { getServerClient } from "@/lib/db/client";
import type { Post, Pillar, ContentType } from "@/lib/db/types";
import { recommendFeatures, assignVariantForNextPost } from "@/lib/learn-adapt";
import { buildPerformanceContext } from "@/lib/learn-adapt/performance-context";
import { generateCaption } from "@/lib/content-engine/generator";
import { buildHashtags } from "@/lib/content-engine/hashtag-strategy";
import { extractFeatures } from "@/lib/content-engine/feature-extractor";
import { renderForContentType } from "@/lib/content-engine/renderers";
import { publishPostToInstagram } from "@/lib/blotato";
import { uploadRenderedPostAssets, deletePostAssets } from "@/lib/storage";
import { logger } from "@/lib/logger";

export interface PipelineRunResult {
  post_id: string;
  status: "scheduled" | "failed";
  scheduled_for: string | null;
  content_type: ContentType;
  pillar_slug: string;
  error?: string;
}

export interface PipelineRunOptions {
  /** If true, post immediately instead of scheduling. */
  post_now?: boolean;
  /** Override the auto-selected content type. */
  content_type?: ContentType;
  /** Override the auto-selected pillar. */
  pillar_slug?: string;
  /** Skip publishing to Blotato — used for dry runs. */
  dry_run?: boolean;
}

/**
 * Run the full content pipeline once.
 * Generates + schedules exactly one post.
 */
export async function runPipeline(
  opts: PipelineRunOptions = {}
): Promise<PipelineRunResult> {
  const db = getServerClient();
  const started = Date.now();

  // 1. Pick pillar
  const pillar = await selectPillar(opts.pillar_slug);
  if (!pillar) {
    throw new Error("No active pillars configured");
  }

  // 2. Pick content type (weighted by pillar norms)
  const contentType: ContentType =
    opts.content_type ?? pickContentTypeForPillar(pillar.slug);

  // 3. Compute scheduled time (next empty slot, UK 19:00 default)
  const scheduledFor = opts.post_now
    ? new Date()
    : await computeNextSlot();

  // 4. Ask bandit for features (each returns ArmSelection with feature_value)
  const rec = await recommendFeatures({ pillar: pillar.slug });

  // 5. Check for active experiment; if one matches a feature under test,
  //    override the bandit's recommendation with the experiment variant
  const experimentOverride = await assignVariantForNextPost("hook_pattern");
  const hookPattern = experimentOverride ?? rec.hook_pattern.feature_value;

  // 6. Performance context for AI
  const perfContext = await buildPerformanceContext(pillar.slug);

  // 7. Source selection (Frank photo, memory, quote, etc.)
  const source = await pickSource(contentType);

  // 8. Generate caption
  const gen = await generateCaption(
    {
      pillar: pillar.slug,
      content_type: contentType,
      hook_pattern: hookPattern as never,
      caption_length_bucket: rec.caption_length_bucket.feature_value as never,
      posting_hour: parseInt(rec.posting_hour.feature_value, 10),
      day_of_week: rec.day_of_week.feature_value,
      source,
    },
    { performanceContext: perfContext.prose_summary }
  );
  const genOutput = gen.output;

  // 9. Build hashtags (fixed + AI)
  const hashtags = buildHashtags(pillar.slug, genOutput.hashtags);

  // 10. Extract features
  const features = extractFeatures(genOutput.caption, hashtags, scheduledFor);

  // 11. Render visuals if needed
  const mediaAssets = await renderMediaForContentType(contentType, source, genOutput.caption);

  // 12. Determine media_urls based on content type
  let mediaUrls: string[] = [];

  // For frank_photo content type, use the frank_photo_url directly
  if (contentType === "frank_photo" && source?.frank_photo_url) {
    mediaUrls = [source.frank_photo_url];
  }
  // For other content types (carousel, quote, mockup), mediaAssets will be uploaded in step 13a

  // 13. Persist post record (draft)
  const postInsert = {
    status: "draft" as const,
    content_type: contentType,
    pillar_id: pillar.id,
    caption: genOutput.caption,
    hashtags,
    media_urls: mediaUrls, // Will be updated after upload
    local_assets: { rendered: mediaAssets.map((a) => ({ bytes: a.buffer.length, width: a.width, height: a.height })) },
    scheduled_for: scheduledFor.toISOString(),
    features,
    experiment_id: experimentOverride ? await findActiveExperimentId("hook_pattern") : null,
    experiment_variant: experimentOverride ?? null,
  };

  const { data: post, error: insertError } = await db
    .from("posts")
    .insert(postInsert)
    .select()
    .single();

  if (insertError || !post) {
    logger.error("pipeline.insert_failed", { error: insertError });
    throw new Error(`Failed to insert post: ${insertError?.message}`);
  }

  if (opts.dry_run) {
    logger.info("pipeline.dry_run_complete", {
      post_id: post.id,
      duration_ms: Date.now() - started,
    });
    return {
      post_id: post.id,
      status: "scheduled",
      scheduled_for: post.scheduled_for,
      content_type: contentType,
      pillar_slug: pillar.slug,
    };
  }

  // 14. Upload rendered media assets to Supabase Storage (if any)
  let finalMediaUrls = mediaUrls;
  if (mediaAssets.length > 0) {
    try {
      finalMediaUrls = await uploadRenderedPostAssets(post.id, mediaAssets);
      logger.debug("pipeline.media_uploaded", {
        post_id: post.id,
        count: finalMediaUrls.length,
      });
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      logger.error("pipeline.media_upload_failed", { post_id: post.id, error });
      await deletePostAssets(post.id); // Cleanup on failure
      throw new Error(`Failed to upload media assets: ${error}`);
    }

    // Update post with uploaded media URLs
    const { error: updateError } = await db
      .from("posts")
      .update({ media_urls: finalMediaUrls })
      .eq("id", post.id);

    if (updateError) {
      logger.error("pipeline.media_urls_update_failed", {
        post_id: post.id,
        error: updateError.message,
      });
      await deletePostAssets(post.id); // Cleanup on failure
      throw new Error(
        `Failed to update post media_urls: ${updateError.message}`
      );
    }
  }

  // 15. Publish to Blotato
  try {
    const igAccountId = process.env.BLOTATO_IG_ACCOUNT_ID;
    if (!igAccountId) throw new Error("BLOTATO_IG_ACCOUNT_ID not set");

    // Re-fetch post with updated media_urls for publishing
    const { data: postWithMedia, error: fetchError } = await db
      .from("posts")
      .select("*")
      .eq("id", post.id)
      .single();

    if (fetchError || !postWithMedia) {
      throw new Error(`Failed to fetch post for publishing: ${fetchError?.message}`);
    }

    const { blotato_post_id, blotato_schedule_id } = await publishPostToInstagram(
      postWithMedia as Post,
      igAccountId
    );

    await db
      .from("posts")
      .update({
        status: "scheduled",
        blotato_post_id,
        blotato_schedule_id,
      })
      .eq("id", post.id);

    logger.info("pipeline.scheduled", {
      post_id: post.id,
      blotato_post_id,
      scheduled_for: post.scheduled_for,
      duration_ms: Date.now() - started,
    });

    return {
      post_id: post.id,
      status: "scheduled",
      scheduled_for: post.scheduled_for,
      content_type: contentType,
      pillar_slug: pillar.slug,
    };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    logger.error("pipeline.publish_failed", { post_id: post.id, error });
    await db.from("posts").update({ status: "failed" }).eq("id", post.id);
    return {
      post_id: post.id,
      status: "failed",
      scheduled_for: post.scheduled_for,
      content_type: contentType,
      pillar_slug: pillar.slug,
      error,
    };
  }
}

/**
 * Top up the queue to target depth (default: 7 days).
 * Called by daily cron.
 */
export async function topUpQueue(targetDepth = 7): Promise<PipelineRunResult[]> {
  const db = getServerClient();
  const now = new Date();
  const { count } = await db
    .from("posts")
    .select("*", { count: "exact", head: true })
    .in("status", ["scheduled"])
    .gte("scheduled_for", now.toISOString());

  const gap = targetDepth - (count ?? 0);
  if (gap <= 0) {
    logger.info("pipeline.queue_full", { current: count, target: targetDepth });
    return [];
  }

  logger.info("pipeline.top_up", { current: count, target: targetDepth, gap });

  const results: PipelineRunResult[] = [];
  for (let i = 0; i < gap; i++) {
    try {
      const r = await runPipeline();
      results.push(r);
    } catch (err) {
      logger.error("pipeline.top_up_iteration_failed", { i, error: String(err) });
    }
  }
  return results;
}

// =========================================================================
// Helpers
// =========================================================================

async function selectPillar(slug?: string): Promise<Pillar | null> {
  const db = getServerClient();
  if (slug) {
    const { data } = await db.from("pillars").select("*").eq("slug", slug).single();
    return data as Pillar | null;
  }

  // Weighted random pick from active pillars, biased toward pillars that are
  // UNDER their weekly target (checks posts_7d count vs target_weekly_pct).
  const { data: pillars } = await db.from("pillars").select("*").eq("is_active", true);
  if (!pillars || pillars.length === 0) return null;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: recentPosts } = await db
    .from("posts")
    .select("pillar_id")
    .gte("scheduled_for", sevenDaysAgo);

  const actualCounts = new Map<string, number>();
  (recentPosts ?? []).forEach((p) => {
    if (p.pillar_id) actualCounts.set(p.pillar_id, (actualCounts.get(p.pillar_id) ?? 0) + 1);
  });

  const totalPosts = recentPosts?.length ?? 0;
  const deficits = (pillars as Pillar[]).map((p) => {
    const actualPct = totalPosts > 0 ? ((actualCounts.get(p.id) ?? 0) / totalPosts) * 100 : 0;
    const deficit = Math.max(0, p.target_weekly_pct - actualPct);
    return { pillar: p, weight: deficit + 0.5 }; // +0.5 so no pillar has zero chance
  });

  const totalWeight = deficits.reduce((s, d) => s + d.weight, 0);
  let r = Math.random() * totalWeight;
  for (const d of deficits) {
    r -= d.weight;
    if (r <= 0) return d.pillar;
  }
  return deficits[0].pillar;
}

function pickContentTypeForPillar(pillarSlug: string): ContentType {
  // Soft mapping. Some pillars naturally map to specific content types.
  const preferences: Record<string, Array<{ type: ContentType; weight: number }>> = {
    frank_life:      [{ type: "frank_photo", weight: 0.8 }, { type: "quote", weight: 0.2 }],
    grief_education: [{ type: "carousel", weight: 0.6 }, { type: "quote", weight: 0.3 }, { type: "frank_photo", weight: 0.1 }],
    memory_stories:  [{ type: "memory", weight: 0.8 }, { type: "quote", weight: 0.2 }],
    community:       [{ type: "quote", weight: 0.5 }, { type: "carousel", weight: 0.3 }, { type: "frank_photo", weight: 0.2 }],
    product:         [{ type: "mockup", weight: 0.7 }, { type: "carousel", weight: 0.3 }],
  };
  const options = preferences[pillarSlug] ?? [{ type: "frank_photo" as ContentType, weight: 1 }];
  const total = options.reduce((s, o) => s + o.weight, 0);
  let r = Math.random() * total;
  for (const o of options) {
    r -= o.weight;
    if (r <= 0) return o.type;
  }
  return options[0].type;
}

async function computeNextSlot(): Promise<Date> {
  const db = getServerClient();
  // Find latest scheduled_for and add 24h, default to tomorrow 19:00 UK.
  const { data } = await db
    .from("posts")
    .select("scheduled_for")
    .in("status", ["scheduled", "posted"])
    .order("scheduled_for", { ascending: false })
    .limit(1)
    .single();

  if (data?.scheduled_for) {
    const last = new Date(data.scheduled_for);
    last.setUTCDate(last.getUTCDate() + 1);
    return last;
  }
  // Default: tomorrow at 19:00 UK (18:00 UTC in BST, 19:00 UTC in GMT — close enough)
  const slot = new Date();
  slot.setUTCDate(slot.getUTCDate() + 1);
  slot.setUTCHours(18, 0, 0, 0);
  return slot;
}

interface SourceShape {
  frank_photo_id?: string;
  frank_photo_url?: string;
  memory_text?: string;
  quote_text?: string;
  feature_announcement?: string;
}

async function pickSource(contentType: ContentType): Promise<SourceShape | undefined> {
  const db = getServerClient();
  if (contentType === "frank_photo") {
    const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString();
    const { data } = await db
      .from("frank_photos")
      .select("*")
      .eq("is_available", true)
      .or(`last_used_at.is.null,last_used_at.lt.${sixMonthsAgo}`)
      .order("last_used_at", { ascending: true, nullsFirst: true })
      .limit(1)
      .single();
    if (data) {
      // Mark as used
      await db
        .from("frank_photos")
        .update({ used_count: (data.used_count ?? 0) + 1, last_used_at: new Date().toISOString() })
        .eq("id", data.id);
      return { frank_photo_id: data.id, frank_photo_url: data.public_url ?? undefined };
    }
  }
  // TODO: memory source needs user_memories table (Phase 2 follow-up)
  // TODO: quote source needs curated quote library
  return undefined;
}

async function renderMediaForContentType(
  contentType: ContentType,
  source: SourceShape | undefined,
  caption: string
): Promise<Array<{ buffer: Buffer; width: number; height: number; mimeType: string }>> {
  if (contentType === "frank_photo") {
    // Photo is already external — Blotato will consume the URL directly
    return [];
  }
  if (contentType === "carousel") {
    // TODO: split caption into slides intelligently. For now, a simple 3-slide default.
    const slides = splitCaptionIntoSlides(caption);
    return renderForContentType("carousel", {
      title: slides[0].heading,
      slides,
    });
  }
  if (contentType === "quote") {
    return [await renderForContentType("quote", { quote: caption, theme: "warm" })].flat();
  }
  if (contentType === "mockup") {
    if (!source?.feature_announcement) return [];
    return [
      await renderForContentType("mockup", {
        app_screenshot_url: source.feature_announcement,
        caption,
      }),
    ].flat();
  }
  return [];
}

function splitCaptionIntoSlides(caption: string) {
  // Very simple splitter: sentences → slides, max 6 slides.
  const sentences = caption
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 0);
  const sliced = sentences.slice(0, 6);
  return sliced.map((body, i) => ({
    heading: i === 0 ? "A note on grief" : "",
    body,
    slide_number: i + 1,
    total_slides: sliced.length,
  }));
}

async function findActiveExperimentId(featureName: string): Promise<string | null> {
  const db = getServerClient();
  const { data } = await db
    .from("experiments")
    .select("id")
    .eq("feature_under_test", featureName)
    .eq("status", "running")
    .limit(1)
    .single();
  return data?.id ?? null;
}
