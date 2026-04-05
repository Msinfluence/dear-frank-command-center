import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// POST /api/posts/pause-all — set all scheduled posts to paused
export async function POST() {
  const db = getServerClient();

  const { error } = await db
    .from("posts")
    .update({ status: "paused" })
    .eq("status", "scheduled");

  if (error) {
    logger.error("posts.pause_all_failed", { error: error.message });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  logger.info("posts.paused_all");
  return NextResponse.json({ success: true });
}
