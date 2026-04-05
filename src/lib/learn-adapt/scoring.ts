// Performance scoring — composite metric from Instagram engagement

import { type PostMetrics } from "@/lib/db/types";

/**
 * Compute a composite performance score from post metrics.
 *
 * Formula: 0.4 * (saves/reach) + 0.3 * (shares/reach) + 0.2 * (comments/reach) + 0.1 * (profile_visits/reach)
 *
 * Instagram engagement rates are typically 0-0.1, so we normalize by multiplying by 10 and clipping to [0, 1].
 *
 * @param metrics Post metrics from Instagram
 * @param reach Total reach of the post
 * @returns Score in [0, 1]. Returns 0 if reach is 0 or metrics are null.
 *
 * ASSUMPTION: we weight saves and shares (action-oriented behaviors) more heavily than comments.
 * ASSUMPTION: profile visits indicate brand interest, but less heavily.
 */
export function computePerformanceScore(
  metrics: PostMetrics | null,
  reach: number
): number {
  if (!metrics || reach === 0) {
    return 0;
  }

  const saveRate = metrics.saves / reach;
  const shareRate = metrics.shares / reach;
  const commentRate = metrics.comments / reach;
  const profileVisitRate = metrics.profile_visits / reach;

  // Weighted composite: 40% saves, 30% shares, 20% comments, 10% profile visits
  const rawScore =
    0.4 * saveRate + 0.3 * shareRate + 0.2 * commentRate + 0.1 * profileVisitRate;

  // Normalize: IG engagement rates are typically 0–0.1, so multiply by 10 then clip to [0, 1]
  const normalized = Math.min(rawScore * 10, 1);

  return Math.max(normalized, 0);
}
