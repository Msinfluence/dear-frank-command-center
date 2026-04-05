// Weekly cron: conclude any experiments with enough data, generate weekly insights.
// Monday 09:00 UTC.
import { NextResponse } from "next/server";
import { concludeExpiredExperiments } from "@/lib/learn-adapt/experiments";
import { generateWeeklyInsights } from "@/lib/learn-adapt/weekly-insights";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const concluded = await concludeExpiredExperiments();
  const insights = await generateWeeklyInsights();
  logger.info("cron.weekly.complete", { concluded, insights_count: insights.insights.length });
  return NextResponse.json({ ok: true, concluded, insights });
}
