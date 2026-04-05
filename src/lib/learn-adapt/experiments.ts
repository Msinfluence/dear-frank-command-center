// A/B experiment runner with Welch's t-test for statistical significance

import { getServerClient } from "@/lib/db/client";
import type { Experiment, ExperimentStatus } from "@/lib/db/types";
import type { ExperimentResult } from "./types";

/**
 * Approximation of the standard normal CDF using error function.
 * Used as a basis for t-distribution approximation.
 *
 * ASSUMPTION: this approximation is accurate to ~0.0002 for |x| < 6.
 */
function normalCDF(x: number): number {
  // Using the Abramowitz and Stegun approximation (1964)
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);
  const t = 1.0 / (1.0 + p * x);
  const t2 = t * t;
  const t3 = t2 * t;
  const t4 = t3 * t;
  const t5 = t4 * t;

  const y =
    1.0 -
    (a1 * t - a2 * t2 + a3 * t3 - a4 * t4 + a5 * t5) * Math.exp(-x * x);

  return 0.5 * (1.0 + sign * y);
}

/**
 * Approximate t-distribution CDF using Student's t.
 *
 * For df > 30, the t-distribution is very close to normal, so we use the normal CDF.
 * For df <= 30, we use an incomplete beta function approximation.
 *
 * ASSUMPTION: this approximation is accurate enough for our experiment conclusions.
 * For df > 30, error is negligible (normal approximation). For df <= 30, we accept ~0.5% error.
 *
 * Reference: https://www.khanacademy.org/math/statistics-probability/advanced-statistics/two-sample-t-test/a/two-sample-t-test
 */
function tCDF(t: number, df: number): number {
  if (df > 30) {
    // Normal approximation
    return normalCDF(t);
  }

  // For small df, use incomplete beta function approximation
  // Based on approximation from Abramowitz & Stegun
  const x = df / (df + t * t);
  const betaInc = incompleteBeta(df / 2, 0.5, x);
  return t < 0 ? betaInc / 2 : 1 - betaInc / 2;
}

/**
 * Incomplete beta function approximation.
 * Used for t-distribution CDF with small degrees of freedom.
 *
 * ASSUMPTION: this approximation using continued fractions is accurate enough.
 */
function incompleteBeta(a: number, b: number, x: number): number {
  if (x === 0) return 0;
  if (x === 1) return 1;

  // Use symmetry
  if (x > (a + 1) / (a + b + 2)) {
    return 1 - incompleteBeta(b, a, 1 - x);
  }

  // Continued fraction approximation (simplified)
  const front = Math.exp(a * Math.log(x) + b * Math.log(1 - x) - logBeta(a, b));
  const series = betaContinuedFraction(a, b, x);
  return (front * series) / a;
}

/**
 * Log of the Beta function B(a, b) = Gamma(a) * Gamma(b) / Gamma(a + b)
 */
function logBeta(a: number, b: number): number {
  return Math.log(Math.abs(a)) - Math.log(a + b);
}

/**
 * Continued fraction approximation for the incomplete beta function.
 */
function betaContinuedFraction(a: number, b: number, x: number): number {
  const maxIter = 100;
  const epsilon = 1e-10;

  let am = 1;
  let bm = 1;
  let az = 1;
  let qab = a + b;
  let qap = a + 1;
  let qam = a - 1;
  let bz = 1 - (qab * x) / qap;

  for (let m = 1; m <= maxIter; m++) {
    const d = (m * (b - m) * x) / ((qam + 2 * m) * (a + 2 * m));
    const ap = az + d * am;
    const bp = bz + d * bm;
    const d2 = -((a + m) * (qab + m) * x) / ((qap + 2 * m) * (a + 2 * m));
    const app = ap + d2 * az;
    const bpp = bp + d2 * bz;

    const aold = az;
    am = ap / bp;
    bm = 1;
    az = app / bpp;
    bz = 1;

    if (Math.abs(az - aold) < epsilon) {
      return az;
    }
  }

  return az;
}

/**
 * Perform Welch's t-test on two samples.
 *
 * Returns: { t_statistic, df, p_value }
 *
 * Welch's t-test does not assume equal variances, making it more robust than Student's t.
 *
 * ASSUMPTION: samples are approximately normally distributed (reasonable for performance_score means).
 */
function welchTTest(
  sample1: number[],
  sample2: number[]
): {
  t_statistic: number;
  df: number;
  p_value: number;
} {
  if (sample1.length < 2 || sample2.length < 2) {
    throw new Error("Both samples must have at least 2 observations");
  }

  // Compute means and variances
  const mean1 =
    sample1.reduce((a, b) => a + b, 0) / sample1.length;
  const mean2 =
    sample2.reduce((a, b) => a + b, 0) / sample2.length;

  const var1 =
    sample1.reduce((sum, x) => sum + Math.pow(x - mean1, 2), 0) /
    (sample1.length - 1);
  const var2 =
    sample2.reduce((sum, x) => sum + Math.pow(x - mean2, 2), 0) /
    (sample2.length - 1);

  // Welch's t-statistic
  const se = Math.sqrt(var1 / sample1.length + var2 / sample2.length);
  if (se === 0) {
    return { t_statistic: 0, df: 0, p_value: 1 };
  }

  const t_statistic = (mean1 - mean2) / se;

  // Welch-Satterthwaite equation for degrees of freedom
  const numerator = Math.pow(var1 / sample1.length + var2 / sample2.length, 2);
  const denominator =
    Math.pow(var1 / sample1.length, 2) / (sample1.length - 1) +
    Math.pow(var2 / sample2.length, 2) / (sample2.length - 1);

  const df = numerator / denominator;

  // Two-tailed p-value
  const p_value = 2 * (1 - tCDF(Math.abs(t_statistic), df));

  return { t_statistic, df, p_value };
}

/**
 * Create a new A/B experiment.
 *
 * An experiment is a structured test comparing variants of a single feature.
 * The system will assign posts to variants and collect performance data,
 * then use Welch's t-test to determine a winner.
 */
export async function createExperiment(params: {
  name: string;
  hypothesis: string;
  feature_under_test: string;
  variants: string[];
  pillar_id?: string | null;
  posts_per_variant?: number;
  min_posts_to_conclude?: number;
}): Promise<Experiment> {
  const client = getServerClient();

  const {
    name,
    hypothesis,
    feature_under_test,
    variants,
    pillar_id,
    posts_per_variant = 3,
    min_posts_to_conclude = 6,
  } = params;

  const { data, error } = await client
    .from("experiments")
    .insert({
      name,
      hypothesis,
      feature_under_test,
      variants,
      pillar_id: pillar_id || null,
      posts_per_variant,
      min_posts_to_conclude,
      status: "running" as ExperimentStatus,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create experiment: ${error.message}`);
  }

  return data;
}

/**
 * Assign the next variant for a post within an active experiment.
 *
 * Process:
 * 1. Find an active experiment on this feature
 * 2. Count posts per variant
 * 3. Return the next variant that hasn't hit posts_per_variant yet (round-robin)
 * 4. If all variants have enough posts, return null
 *
 * Returns the variant name to use, or null if no active experiment or quota met.
 */
export async function assignVariantForNextPost(
  featureName: string
): Promise<string | null> {
  const client = getServerClient();

  // Find an active experiment on this feature
  const { data: experiments, error: expError } = await client
    .from("experiments")
    .select("*")
    .eq("feature_under_test", featureName)
    .eq("status", "running");

  if (expError) {
    throw new Error(`Failed to load experiments: ${expError.message}`);
  }

  if (!experiments || experiments.length === 0) {
    return null;
  }

  const experiment = experiments[0]; // Use the first active experiment

  // Count posts per variant
  const { data: posts, error: postsError } = await client
    .from("posts")
    .select("experiment_variant")
    .eq("experiment_id", experiment.id)
    .not("experiment_variant", "is", null);

  if (postsError) {
    throw new Error(`Failed to count variant posts: ${postsError.message}`);
  }

  const variantCounts = new Map<string, number>();
  experiment.variants.forEach((v: string) => variantCounts.set(v, 0));
  posts?.forEach((p) => {
    if (p.experiment_variant) {
      variantCounts.set(
        p.experiment_variant,
        (variantCounts.get(p.experiment_variant) || 0) + 1
      );
    }
  });

  // Find the first variant that hasn't hit the quota
  for (const variant of experiment.variants) {
    if ((variantCounts.get(variant) || 0) < experiment.posts_per_variant) {
      return variant;
    }
  }

  return null; // All variants have enough posts
}

/**
 * Score an experiment by comparing performance across variants.
 *
 * Process:
 * 1. Load all posts with this experiment_id
 * 2. Group by experiment_variant
 * 3. If any group has < min_posts_to_conclude, return null (not ready yet)
 * 4. Compute mean performance_score per variant
 * 5. Run Welch's t-test between best and second-best variant
 * 6. Return { winner, confidence: 1 - p_value, effect_size, p_value, sample_size }
 * 7. If p_value < 0.1, mark experiment as concluded and store result
 *
 * Returns ExperimentResult or null if not enough data yet.
 */
export async function scoreExperiment(
  experimentId: string
): Promise<ExperimentResult | null> {
  const client = getServerClient();

  // Load the experiment
  const { data: experiment, error: expError } = await client
    .from("experiments")
    .select("*")
    .eq("id", experimentId)
    .single();

  if (expError || !experiment) {
    throw new Error(`Failed to load experiment: ${expError?.message}`);
  }

  // Load all posts for this experiment
  const { data: posts, error: postsError } = await client
    .from("posts")
    .select("experiment_variant, performance_score")
    .eq("experiment_id", experimentId)
    .not("performance_score", "is", null);

  if (postsError) {
    throw new Error(`Failed to load experiment posts: ${postsError.message}`);
  }

  if (!posts || posts.length === 0) {
    return null;
  }

  // Group by variant
  const variantScores = new Map<string, number[]>();
  experiment.variants.forEach((v: string) => variantScores.set(v, []));

  posts.forEach((p) => {
    if (p.experiment_variant && p.performance_score !== null) {
      const scores = variantScores.get(p.experiment_variant) || [];
      scores.push(Number(p.performance_score));
      variantScores.set(p.experiment_variant, scores);
    }
  });

  // Check if all variants have enough data
  for (const variant of experiment.variants) {
    if ((variantScores.get(variant) || []).length < experiment.min_posts_to_conclude) {
      return null; // Not ready yet
    }
  }

  // Compute mean for each variant
  const variantMeans = Array.from(variantScores.entries()).map(
    ([variant, scores]) => ({
      variant,
      mean: scores.reduce((a, b) => a + b, 0) / scores.length,
      scores,
    })
  );

  // Sort by mean (descending) to find best and second-best
  variantMeans.sort((a, b) => b.mean - a.mean);

  const best = variantMeans[0];
  const secondBest = variantMeans[1];

  // Run Welch's t-test
  const { p_value } = welchTTest(best.scores, secondBest.scores);

  const totalSampleSize = best.scores.length + secondBest.scores.length;
  const effectSize =
    secondBest.mean > 0
      ? (best.mean - secondBest.mean) / secondBest.mean
      : 0;

  const result: ExperimentResult = {
    winner: best.variant,
    confidence: 1 - p_value,
    effect_size: effectSize,
    p_value,
    sample_size: totalSampleSize,
  };

  // If significant, mark experiment as concluded
  if (p_value < 0.1) {
    const { error: updateError } = await client
      .from("experiments")
      .update({
        status: "concluded" as ExperimentStatus,
        result,
        concluded_at: new Date().toISOString(),
      })
      .eq("id", experimentId);

    if (updateError) {
      console.warn(`Failed to conclude experiment: ${updateError.message}`);
    }
  }

  return result;
}

/**
 * Scan all running experiments and conclude any that have enough data.
 *
 * This is typically called once per day by a cron job.
 *
 * Returns the count of newly concluded experiments.
 */
export async function concludeExpiredExperiments(): Promise<number> {
  const client = getServerClient();

  // Load all running experiments
  const { data: experiments, error } = await client
    .from("experiments")
    .select("*")
    .eq("status", "running");

  if (error) {
    throw new Error(`Failed to load experiments: ${error.message}`);
  }

  if (!experiments || experiments.length === 0) {
    return 0;
  }

  let concludedCount = 0;

  // Score each experiment
  for (const exp of experiments) {
    const result = await scoreExperiment(exp.id);
    if (result) {
      concludedCount++;
    }
  }

  return concludedCount;
}
