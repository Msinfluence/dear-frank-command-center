// Thompson sampling implementation — contextual multi-armed bandit for feature selection

import { getServerClient } from "@/lib/db/client";
import type { ArmSelection, BanditRecommendation } from "./types";

/**
 * Sample a value from a Gamma distribution using Marsaglia & Tsang method.
 * Used as an intermediate step for Beta distribution sampling.
 *
 * ASSUMPTION: approximation using Marsaglia & Tsang is accurate enough for our use case.
 * Reference: https://en.wikipedia.org/wiki/Gamma_distribution#Generating_gamma-distributed_random_variables
 */
function sampleGamma(alpha: number): number {
  if (alpha < 1) {
    // Use a different method for alpha < 1
    return sampleGamma(alpha + 1) * Math.pow(Math.random(), 1 / alpha);
  }

  const d = alpha - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);

  while (true) {
    const z = gaussianRandom();
    const v = 1 + c * z;

    if (v <= 0) continue;

    const v3 = v * v * v;
    const u = Math.random();

    if (
      u < 1 - 0.0331 * z * z * z * z &&
      Math.log(u) < 0.5 * z * z + d * (1 - v + Math.log(v))
    ) {
      return d * v3;
    }
  }
}

/**
 * Generate a standard normal random variable using Box-Muller transform.
 */
function gaussianRandom(): number {
  const u1 = Math.random();
  const u2 = Math.random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Sample from Beta(alpha, beta) distribution.
 * Uses the fact that if X ~ Gamma(alpha, 1) and Y ~ Gamma(beta, 1), then X/(X+Y) ~ Beta(alpha, beta).
 *
 * ASSUMPTION: Gamma sampling with Marsaglia & Tsang is sufficiently accurate for our posterior inference.
 */
function sampleFromBeta(alpha: number, beta: number): number {
  const x = sampleGamma(alpha);
  const y = sampleGamma(beta);
  return x / (x + y);
}

/**
 * Select an arm for a given feature using Thompson sampling.
 *
 * Strategy:
 * 1. Load all arms for the feature from the database
 * 2. With probability explorationRate, select uniformly at random (exploration)
 * 3. Otherwise, sample theta from each arm's Beta(alpha, beta) and select the arm with max theta (exploitation)
 * 4. Return the selected arm + sampled theta
 *
 * ASSUMPTION: explorationRate = 0.2 provides a good balance between exploration and exploitation.
 * This is a standard epsilon-greedy-style parameter; can be tuned based on performance.
 */
export async function selectArm(
  featureName: string,
  explorationRate: number = 0.2
): Promise<ArmSelection> {
  const client = getServerClient();

  // Load all arms for this feature
  const { data: arms, error } = await client
    .from("bandit_arms")
    .select("*")
    .eq("feature_name", featureName);

  if (error) {
    throw new Error(
      `Failed to load bandit arms for ${featureName}: ${error.message}`
    );
  }

  if (!arms || arms.length === 0) {
    throw new Error(`No bandit arms found for feature: ${featureName}`);
  }

  const selectedArm =
    Math.random() < explorationRate
      ? // Exploration: random selection
        arms[Math.floor(Math.random() * arms.length)]
      : // Exploitation: Thompson sampling — select arm with highest sampled theta
        arms.reduce((best, arm) => {
          const thetaBest = sampleFromBeta(
            Number(best.alpha),
            Number(best.beta)
          );
          const thetaCurrent = sampleFromBeta(
            Number(arm.alpha),
            Number(arm.beta)
          );
          return thetaCurrent > thetaBest ? arm : best;
        });

  const sampledTheta = sampleFromBeta(
    Number(selectedArm.alpha),
    Number(selectedArm.beta)
  );

  return {
    feature_name: selectedArm.feature_name,
    feature_value: selectedArm.feature_value,
    sampled_theta: sampledTheta,
  };
}

/**
 * Recommend feature values for the next post using Thompson sampling.
 *
 * Calls selectArm for each primary feature:
 * - hook_pattern
 * - caption_length_bucket
 * - posting_hour
 * - day_of_week
 *
 * Returns a combined recommendation with per-feature confidence scores.
 */
export async function recommendFeatures(context?: {
  pillar?: string;
}): Promise<BanditRecommendation> {
  const features = [
    "hook_pattern",
    "caption_length_bucket",
    "posting_hour",
    "day_of_week",
  ];

  const selections = await Promise.all(features.map((f) => selectArm(f)));

  const confidences: Record<string, number> = {};
  selections.forEach((selection) => {
    // Confidence is the sampled theta — higher theta = higher confidence in that arm
    confidences[selection.feature_name] = selection.sampled_theta;
  });

  return {
    hook_pattern: selections[0],
    caption_length_bucket: selections[1],
    posting_hour: selections[2],
    day_of_week: selections[3],
    confidences,
  };
}

/**
 * Update a bandit arm with a new reward.
 *
 * The reward is the performance_score from a post (0 to 1).
 * We update the Beta distribution parameters:
 * - alpha += reward
 * - beta += (1 - reward)
 * - pulls += 1
 * - total_reward += reward
 * - last_pulled_at = now()
 *
 * Uses a Postgres atomic update to avoid race conditions.
 *
 * ASSUMPTION: reward is always in [0, 1]. This is guaranteed by computePerformanceScore.
 */
export async function updateArm(
  featureName: string,
  featureValue: string,
  reward: number
): Promise<void> {
  if (reward < 0 || reward > 1) {
    throw new Error(`Reward must be in [0, 1], got ${reward}`);
  }

  const client = getServerClient();

  // Atomic update via Postgres function (see migrations/001_initial_schema.sql)
  const { error } = await client.rpc("update_bandit_arm", {
    p_feature_name: featureName,
    p_feature_value: featureValue,
    p_reward: reward,
  });

  if (error) {
    throw new Error(
      `Failed to update bandit arm ${featureName}=${featureValue}: ${error.message}`
    );
  }
}
