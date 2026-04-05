// Weekly insights generation — periodic analysis + experiment conclusion

import { getServerClient } from "@/lib/db/client";
import { buildPerformanceContext } from "./performance-context";
import { concludeExpiredExperiments } from "./experiments";

export interface WeeklyInsights {
  headline: string;
  insights: string[];
  actions: string[];
}

/**
 * Generate weekly insights about post performance and feature patterns.
 *
 * This runs once per week (e.g., Monday morning) and:
 * 1. Analyzes posts from the past 7 days
 * 2. Concludes any experiments with sufficient data
 * 3. Identifies emerging patterns from bandit arms
 * 4. Returns human-readable insights for dashboard display
 *
 * Typically called by a cron job.
 */
export async function generateWeeklyInsights(): Promise<WeeklyInsights> {
  const client = getServerClient();

  // Load posts from past 7 days
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const { data: recentPosts, error: postsError } = await client
    .from("posts")
    .select("*")
    .gte("created_at", sevenDaysAgo.toISOString())
    .eq("status", "posted");

  if (postsError) {
    throw new Error(`Failed to load recent posts: ${postsError.message}`);
  }

  // Conclude any experiments with sufficient data
  const concludedCount = await concludeExpiredExperiments();

  // Build performance context to understand top patterns
  const context = await buildPerformanceContext();

  // Compile insights
  const insights: string[] = [];
  const actions: string[] = [];

  // Headline
  let headline = "Weekly Performance Summary";

  if (recentPosts && recentPosts.length > 0) {
    headline = `${recentPosts.length} posts analyzed this week`;

    // Compute average performance score
    const scoredPosts = recentPosts.filter((p) => p.performance_score);
    if (scoredPosts.length > 0) {
      const avgScore =
        scoredPosts.reduce((sum, p) => sum + (p.performance_score || 0), 0) /
        scoredPosts.length;
      insights.push(
        `Average performance score: ${(avgScore * 100).toFixed(1)}% (higher is better)`
      );
    }
  }

  // Add context prose if available
  if (context.prose_summary) {
    insights.push(context.prose_summary);
  }

  // Suggest actions based on top performers
  if (context.top_performers.length > 0) {
    const topFeature = context.top_performers[0];
    actions.push(
      `Increase use of ${topFeature.feature}=${topFeature.value} (${(topFeature.lift * 100).toFixed(0)}% lift)`
    );
  }

  // Suggest investigating underperformers
  if (context.underperformers.length > 0) {
    const worstFeature = context.underperformers[
      context.underperformers.length - 1
    ];
    const pct = Math.abs(worstFeature.lift * 100).toFixed(0);
    actions.push(
      `Reconsider ${worstFeature.feature}=${worstFeature.value} (${pct}% below average)`
    );
  }

  // Report on concluded experiments
  if (concludedCount > 0) {
    insights.push(`${concludedCount} experiment(s) concluded with a winner.`);
    actions.push("Review concluded experiments and implement winners.");
  }

  // Cold-start guidance
  if (!recentPosts || recentPosts.length === 0) {
    insights.push("No posts published this week. Continue building the content queue.");
    actions.push("Schedule posts across different features to gather learning data.");
  }

  return {
    headline,
    insights: insights.length > 0 ? insights : ["No data yet for this period."],
    actions:
      actions.length > 0
        ? actions
        : ["Continue posting regularly to gather learning signals."],
  };
}
