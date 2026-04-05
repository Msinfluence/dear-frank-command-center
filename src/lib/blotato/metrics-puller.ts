/**
 * Metrics Pulling from Blotato
 * Extracts engagement metrics from published posts (available after ~48h)
 */

import type { PostMetrics } from '../db/types';
import { BlotatoClient } from './client';
import { logger } from '../logger';

/**
 * pullMetricsForPost
 * Fetches the current status + metrics for a published post from Blotato
 *
 * @returns PostMetrics if available, null if metrics not yet ready
 * @throws BlotatoError on API failure
 */
export async function pullMetricsForPost(
  client: BlotatoClient,
  blotatoPostId: string,
): Promise<PostMetrics | null> {
  logger.debug('Pulling metrics for post', { blotatoPostId });

  const postStatus = await client.getPostStatus(blotatoPostId);

  // ASSUMPTION: Blotato returns metrics in a 'metrics' field once data is available
  // Metrics may be null/undefined if post is too new or still collecting data
  if (!postStatus.metrics) {
    logger.debug('Metrics not yet available', { blotatoPostId, status: postStatus.status });
    return null;
  }

  // Extract and validate metrics shape
  const metrics: PostMetrics = {
    reach: postStatus.metrics.reach ?? 0,
    impressions: postStatus.metrics.impressions ?? 0,
    likes: postStatus.metrics.likes ?? 0,
    saves: postStatus.metrics.saves ?? 0,
    comments: postStatus.metrics.comments ?? 0,
    shares: postStatus.metrics.shares ?? 0,
    profile_visits: postStatus.metrics.profile_visits ?? 0,
    link_clicks: postStatus.metrics.link_clicks ?? 0,
  };

  logger.info('Metrics retrieved', {
    blotatoPostId,
    metrics,
  });

  return metrics;
}
