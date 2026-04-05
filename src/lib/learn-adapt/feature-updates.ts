// Feature-level bandit updates — after post metrics are pulled, update arms

import { getServerClient } from "@/lib/db/client";
import { computePerformanceScore } from "./scoring";
import { updateArm } from "./bandit";
import type { PostFeatures } from "@/lib/db/types";

/**
 * Features that are tracked by the bandit system.
 * When a post is scored, we update the arms for these features.
 */
const BANDIT_TRACKED_FEATURES = [
  "hook_pattern",
  "caption_length_bucket",
  "posting_hour",
  "day_of_week",
] as const;

type TrackedFeature = (typeof BANDIT_TRACKED_FEATURES)[number];

/**
 * Get the value of a tracked feature from post features.
 * Returns null if the feature is not present or not a bandit-tracked feature.
 */
function getFeatureValue(
  features: PostFeatures,
  featureName: TrackedFeature
): string | null {
  const value = features[featureName as keyof PostFeatures];

  if (value === undefined || value === null) {
    return null;
  }

  return String(value);
}

/**
 * Update bandit arms after a post's metrics have been pulled.
 *
 * Process:
 * 1. Load the post with its features and metrics
 * 2. Compute performance_score
 * 3. Save performance_score back to the post record
 * 4. For each tracked feature, call updateArm with the performance_score
 * 5. If the post has an experiment_id, the experiment result recording is handled elsewhere
 *
 * ASSUMPTION: this is called only once per post, after metrics are available.
 * ASSUMPTION: features are always populated for posted posts.
 */
export async function updateArmsFromPost(postId: string): Promise<void> {
  const client = getServerClient();

  // Load the post
  const { data: post, error: postError } = await client
    .from("posts")
    .select("*")
    .eq("id", postId)
    .single();

  if (postError || !post) {
    throw new Error(`Failed to load post ${postId}: ${postError?.message}`);
  }

  // Compute performance score
  const performanceScore = computePerformanceScore(post.metrics, post.metrics?.reach ?? 0);

  // Save performance score back to post
  const { error: updatePostError } = await client
    .from("posts")
    .update({ performance_score: performanceScore })
    .eq("id", postId);

  if (updatePostError) {
    throw new Error(
      `Failed to update post performance score: ${updatePostError.message}`
    );
  }

  // Update bandit arms for each tracked feature
  const features = post.features as PostFeatures;

  for (const featureName of BANDIT_TRACKED_FEATURES) {
    const featureValue = getFeatureValue(features, featureName);

    if (featureValue) {
      await updateArm(featureName, featureValue, performanceScore);
    }
  }
}
