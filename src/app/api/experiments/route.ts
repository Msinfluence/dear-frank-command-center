import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";
import type { Experiment } from "@/lib/db/types";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// GET /api/experiments — list all experiments
export async function GET(req: Request) {
  const url = new URL(req.url);
  const status = url.searchParams.get("status");

  const db = getServerClient();
  let query = db.from("experiments").select("*").order("started_at", { ascending: false }).limit(50);

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) {
    logger.error("experiments.list_failed", { error: error.message });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ experiments: data });
}

// POST /api/experiments — create new experiment
export async function POST(req: Request) {
  try {
    const body = await req.json();

    const { name, hypothesis, feature_under_test, variants, posts_per_variant, pillar_id } = body;

    if (!name || !hypothesis || !feature_under_test || !variants || !Array.isArray(variants)) {
      return NextResponse.json(
        { error: "Missing or invalid required fields" },
        { status: 400 }
      );
    }

    const db = getServerClient();

    const experiment = {
      name,
      hypothesis,
      feature_under_test,
      variants,
      pillar_id: pillar_id || null,
      status: "running" as const,
      posts_per_variant,
      min_posts_to_conclude: posts_per_variant * variants.length,
      started_at: new Date().toISOString(),
      concluded_at: null,
      result: null,
    };

    const { data, error } = await db
      .from("experiments")
      .insert(experiment)
      .select()
      .single();

    if (error) {
      logger.error("experiments.create_failed", { error: error.message });
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    logger.info("experiments.created", { id: data.id, name });
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("experiments.route_error", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
