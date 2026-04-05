// Daily cron: top up the scheduled queue to 7 days deep.
// Triggered by Vercel Cron at 06:00 UTC (see vercel.json).
import { NextResponse } from "next/server";
import { topUpQueue } from "@/lib/orchestrator/pipeline";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5 min

export async function GET(req: Request) {
  // Vercel Cron sends an Authorization header with CRON_SECRET
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const results = await topUpQueue(7);
    logger.info("cron.daily.complete", { generated: results.length });
    return NextResponse.json({
      ok: true,
      generated: results.length,
      results,
    });
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    logger.error("cron.daily.failed", { error });
    return NextResponse.json({ ok: false, error }, { status: 500 });
  }
}
