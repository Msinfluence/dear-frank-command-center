import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// POST /api/posts/[id]/skip — set post status to skipped
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getServerClient();

  const { data, error } = await db
    .from("posts")
    .update({ status: "skipped" })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    logger.error("posts.skip_failed", { id, error: error.message });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  logger.info("posts.skipped", { id });
  return NextResponse.json(data);
}
