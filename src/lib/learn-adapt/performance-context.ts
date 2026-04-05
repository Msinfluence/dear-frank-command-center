// Performance context building — structured insights for AI generation prompts

import { getServerClient } from "@/lib/db/client";
import type { PerformanceContext, PerformanceInsight } from "./types";

/**
 * Build a PerformanceContext for use in AI generation prompts.
 *
 * Process:
 * 1. Load all bandit arms, sorted by posterior mean (alpha / (alpha + beta))
 * 2. Filter to arms with pulls >= 5 (enough statistical data)
 * 3. Identify top 3 and bottom 3 arms per feature (relative to feature average)
 * 4. Compute lift = (arm_mean - feature_avg) / feature_avg
 * 5. Build prose summary: "Posts with hook_pattern=story perform 34% above average..."
 * 6. If insufficient data (<20 total pulls), return empty context with cold-start message
 *
 * ASSUMPTION: posterior mean = alpha / (alpha + beta). This is the standard Beta distribution mean.
 * ASSUMPTION: min_pulls = 5 provides a reasonable confidence threshold; adjust if needed.
 * ASSUMPTION: min_total_pulls = 20 before reporting confidence; adjust for your iteration speed.
 *
 * @param pillarSlug Optional pillar slug to filter arms by context
 * @returns PerformanceContext with top/bottom performers and prose summary
 */
export async function buildPerformanceContext(
  pillarSlug?: string
): Promise<PerformanceContext> {
  const client = getServerClient();

  // Load all bandit arms
  let query = client
    .from("bandit_arms")
    .select("*")
    .gte("pulls", 5);

  // If a pillar is specified, we could filter by context, but for now we use global arms
  // (Future: support pillar-specific context in the schema)

  const { data: arms, error } = await query;

  if (error) {
    throw new Error(`Failed to load bandit arms: ${error.message}`);
  }

  if (!arms || arms.length === 0) {
    return {
      top_performers: [],
      underperformers: [],
      prose_summary:
        "Not enough data yet — exploring feature space. Results will appear after 5+ posts per feature.",
    };
  }

  // Compute posterior mean for each arm
  interface ArmWithMean {
    feature_name: string;
    feature_value: string;
    mean: number;
    pulls: number;
  }

  const armsWithMean: ArmWithMean[] = arms.map((arm) => ({
    feature_name: arm.feature_name,
    feature_value: arm.feature_value,
    mean: Number(arm.alpha) / (Number(arm.alpha) + Number(arm.beta)),
    pulls: arm.pulls,
  }));

  // Check if we have enough total data
  const totalPulls = armsWithMean.reduce((sum, arm) => sum + arm.pulls, 0);
  if (totalPulls < 20) {
    return {
      top_performers: [],
      underperformers: [],
      prose_summary: `Still exploring (${totalPulls} samples so far). Results will stabilize after 20+ posts.`,
    };
  }

  // Group by feature and compute feature average
  const byFeature = new Map<string, ArmWithMean[]>();
  armsWithMean.forEach((arm) => {
    if (!byFeature.has(arm.feature_name)) {
      byFeature.set(arm.feature_name, []);
    }
    byFeature.get(arm.feature_name)!.push(arm);
  });

  // Identify top 3 and bottom 3 per feature (by lift)
  const topPerformers: PerformanceInsight[] = [];
  const underperformers: PerformanceInsight[] = [];

  byFeature.forEach((featureArms, featureName) => {
    const featureAvg =
      featureArms.reduce((sum, arm) => sum + arm.mean, 0) / featureArms.length;

    // Compute lift for each arm
    const armsWithLift = featureArms.map((arm) => ({
      ...arm,
      lift: featureAvg > 0 ? (arm.mean - featureAvg) / featureAvg : 0,
    }));

    // Sort by lift descending and take top 3
    const sorted = armsWithLift.sort((a, b) => b.lift - a.lift);
    topPerformers.push(
      ...sorted.slice(0, 3).map((arm) => ({
        feature: arm.feature_name,
        value: arm.feature_value,
        lift: arm.lift,
      }))
    );

    // Take bottom 3
    underperformers.push(
      ...sorted.slice(-3).map((arm) => ({
        feature: arm.feature_name,
        value: arm.feature_value,
        lift: arm.lift,
      }))
    );
  });

  // Build prose summary
  const proseParts: string[] = [];

  topPerformers.slice(0, 3).forEach((insight) => {
    const pct = Math.round(insight.lift * 100);
    if (pct > 5) {
      proseParts.push(
        `Posts with ${insight.feature}=${insight.value} perform ${pct}% above average.`
      );
    }
  });

  underperformers.slice(-3).forEach((insight) => {
    const pct = Math.round(Math.abs(insight.lift) * 100);
    if (pct > 5) {
      proseParts.push(
        `Posts with ${insight.feature}=${insight.value} underperform by ${pct}%.`
      );
    }
  });

  const proseSummary =
    proseParts.length > 0
      ? proseParts.slice(0, 3).join(" ")
      : "Feature patterns emerging; results inconclusive yet.";

  return {
    top_performers: topPerformers.slice(0, 3),
    underperformers: underperformers.slice(-3),
    prose_summary: proseSummary,
  };
}
