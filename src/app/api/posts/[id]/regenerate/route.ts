import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";
import { runPipeline } from "@/lib/orchestrator/pipeline";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// POST /api/posts/[id]/regenerate — delete current post and run pipeline again
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getServerClient();

  // Get the current post to preserve pillar info
  const { data: currentPost, error: selectError } = await db
    .from("posts")
    .select("pillar_id, content_type")
    .eq("id", id)
    .single();

  if (selectError || !currentPost) {
    logger.error("posts.regenerate_not_found", { id });
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  // Mark old post as skipped instead of deleting (preserves history)
  await db.from("posts").update({ status: "skipped" }).eq("id", id);

  // Run pipeline to generate new post
  try {
    const pillar = currentPost.pillar_id
      ? (await db.from("pillars").select("slug").eq("id", currentPost.pillar_id).single()).data?.slug
      : undefined;

    const result = await runPipeline({
      pillar_slug: pillar,
      content_type: currentPost.content_type,
    });

    logger.info("posts.regenerated", { old_id: id, new_id: result.post_id });
    return NextResponse.json({
      old_post_id: id,
      new_post_id: result.post_id,
      status: result.status,
      scheduled_for: result.scheduled_for,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("posts.regenerate_failed", { id, error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
