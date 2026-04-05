import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// POST /api/experiments/[id]/conclude — conclude an experiment (calls scoreExperiment)
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const url = new URL(req.url);
  const action = url.searchParams.get("action");

  const db = getServerClient();

  if (action === "abort") {
    const { data, error } = await db
      .from("experiments")
      .update({ status: "aborted" })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      logger.error("experiments.abort_failed", { id, error: error.message });
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    logger.info("experiments.aborted", { id });
    return NextResponse.json(data);
  }

  // Default: conclude with scoring
  try {
    // TODO: import and call scoreExperiment from @/lib/learn-adapt/experiments
    // const result = await scoreExperiment(id);

    // For now, mark as concluded without scoring
    const { data, error } = await db
      .from("experiments")
      .update({ status: "concluded", concluded_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      logger.error("experiments.conclude_failed", { id, error: error.message });
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    logger.info("experiments.concluded", { id });
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("experiments.conclude_error", { id, error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
