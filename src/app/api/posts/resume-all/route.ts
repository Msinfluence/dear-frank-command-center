import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// POST /api/posts/resume-all — resume all paused posts
export async function POST() {
  const db = getServerClient();

  const { error } = await db
    .from("posts")
    .update({ status: "scheduled" })
    .eq("status", "paused");

  if (error) {
    logger.error("posts.resume_all_failed", { error: error.message });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  logger.info("posts.resumed_all");
  return NextResponse.json({ success: true });
}
