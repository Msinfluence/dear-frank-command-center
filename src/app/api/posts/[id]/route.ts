import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// PATCH /api/posts/[id] — update caption or hashtags
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const db = getServerClient();
  const updates: Record<string, unknown> = {};

  if (body.caption !== undefined) updates.caption = body.caption;
  if (body.hashtags !== undefined) updates.hashtags = body.hashtags;
  if (body.scheduled_for !== undefined) updates.scheduled_for = body.scheduled_for;

  const { data, error } = await db
    .from("posts")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    logger.error("posts.update_failed", { id, error: error.message });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// DELETE /api/posts/[id] — delete post
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getServerClient();

  // Get post to check if it has a blotato_schedule_id
  const { data: post, error: selectError } = await db
    .from("posts")
    .select("blotato_schedule_id")
    .eq("id", id)
    .single();

  if (selectError) {
    logger.error("posts.delete_not_found", { id });
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  // If scheduled in Blotato, delete the schedule
  if (post?.blotato_schedule_id) {
    try {
      const { BlotatoClient } = await import("@/lib/blotato/client");
      const blotato = new BlotatoClient();
      await blotato.deleteSchedule(post.blotato_schedule_id);
    } catch (err) {
      logger.warn("posts.blotato_delete_failed", { id, scheduleId: post.blotato_schedule_id });
    }
  }

  // Delete from DB
  const { error: deleteError } = await db.from("posts").delete().eq("id", id);

  if (deleteError) {
    logger.error("posts.delete_failed", { id, error: deleteError.message });
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  logger.info("posts.deleted", { id });
  return NextResponse.json({ success: true });
}
