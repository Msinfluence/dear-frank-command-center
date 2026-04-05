// Pull IG performance metrics for posts older than 48h that don't have metrics yet.
// Then feed results into the Learn/Adapt bandit.
// Runs every 4h (see vercel.json).
import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";
import { BlotatoClient } from "@/lib/blotato";
import { pullMetricsForPost } from "@/lib/blotato/metrics-puller";
import { updateArmsFromPost } from "@/lib/learn-adapt/feature-updates";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = getServerClient();
  const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();

  const { data: posts } = await db
    .from("posts")
    .select("id, blotato_post_id")
    .eq("status", "posted")
    .is("metrics_pulled_at", null)
    .lt("posted_at", fortyEightHoursAgo)
    .not("blotato_post_id", "is", null)
    .limit(20);

  if (!posts?.length) {
    return NextResponse.json({ ok: true, processed: 0 });
  }

  const client = new BlotatoClient();
  let updated = 0;
  const errors: Array<{ post_id: string; error: string }> = [];

  for (const post of posts) {
    try {
      const metrics = await pullMetricsForPost(client, post.blotato_post_id!);
      if (!metrics) continue;

      await db
        .from("posts")
        .update({
          metrics,
          metrics_pulled_at: new Date().toISOString(),
        })
        .eq("id", post.id);

      await updateArmsFromPost(post.id);
      updated++;
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      errors.push({ post_id: post.id, error });
      logger.error("cron.pull_metrics.post_failed", { post_id: post.id, error });
    }
  }

  logger.info("cron.pull_metrics.complete", { processed: posts.length, updated, errors: errors.length });
  return NextResponse.json({ ok: true, processed: posts.length, updated, errors });
}
