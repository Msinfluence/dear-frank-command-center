// Manual trigger: generate one post now (for dashboard "Create post" button).
import { NextResponse } from "next/server";
import { runPipeline } from "@/lib/orchestrator/pipeline";
import type { ContentType } from "@/lib/db/types";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const result = await runPipeline({
    content_type: body.content_type as ContentType | undefined,
    pillar_slug: body.pillar_slug as string | undefined,
    post_now: body.post_now === true,
    dry_run: body.dry_run === true,
  });
  return NextResponse.json(result);
}
