/**
 * High-level Post Publishing to Instagram via Blotato
 * Integrates the full pipeline: upload local assets, build caption, post to IG
 */

import type { Post } from '../db/types';
import { BlotatoClient } from './client';
import { uploadMediaFromUrl, uploadMediaFromBuffer } from './upload';
import { logger } from '../logger';

export interface PublishResult {
  blotato_post_id: string;
  blotato_schedule_id?: string;
}

/**
 * publishPostToInstagram
 * Main entry point: takes a Post record, uploads assets, and publishes to Instagram
 *
 * Idempotent: if post.blotato_post_id is already set, returns it without re-posting
 *
 * @param post - The Post record from the database
 * @param igAccountId - The Blotato Instagram account ID (from listAccounts)
 * @param apiKey - Optional Blotato API key (defaults to env var)
 *
 * @throws BlotatoError if upload or posting fails
 * @throws Error if local_assets cannot be resolved
 */
export async function publishPostToInstagram(
  post: Post,
  igAccountId: string,
  apiKey?: string,
): Promise<PublishResult> {
  const client = new BlotatoClient(apiKey);

  // Idempotency: if already posted, return existing IDs
  if (post.blotato_post_id) {
    logger.info('Post already has blotato_post_id, skipping re-publish', {
      postId: post.id,
      blotatoPostId: post.blotato_post_id,
    });
    return {
      blotato_post_id: post.blotato_post_id,
      blotato_schedule_id: post.blotato_schedule_id || undefined,
    };
  }

  logger.info('Publishing post to Instagram', {
    postId: post.id,
    contentType: post.content_type,
  });

  // Step 1: Build media_urls from local_assets if needed
  let mediaUrls = [...post.media_urls]; // Copy existing URLs
  const localAssets = post.local_assets as Record<string, unknown>;

  if (Object.keys(localAssets).length > 0) {
    logger.debug('Processing local assets', {
      postId: post.id,
      assetCount: Object.keys(localAssets).length,
    });

    // ASSUMPTION: local_assets is an object with keys like 'rendered_image', 'carousel_1', etc.
    // and values contain either:
    //   - { type: 'buffer', data: string } (base64-encoded)
    //   - { type: 'url', url: string } (public URL)
    for (const [key, assetValue] of Object.entries(localAssets)) {
      const asset = assetValue as Record<string, unknown>;
      let assetUrl: string;

      if (asset.type === 'buffer' && typeof asset.data === 'string') {
        // Decode base64 buffer and upload to Blotato
        const buffer = Buffer.from(asset.data, 'base64');
        const mimeType = (asset.mime_type as string) || 'image/png';
        assetUrl = await uploadMediaFromBuffer(client, buffer, mimeType);
      } else if (asset.type === 'url' && typeof asset.url === 'string') {
        // Register public URL with Blotato
        assetUrl = await uploadMediaFromUrl(client, asset.url);
      } else {
        logger.warn('Skipping unrecognized asset format', { postId: post.id, key, asset });
        continue;
      }

      mediaUrls.push(assetUrl);
      logger.debug('Asset uploaded', { postId: post.id, key, assetUrl });
    }
  }

  // Step 2: Build the caption with hashtags
  const captionLines = [post.caption];
  if (post.hashtags.length > 0) {
    captionLines.push('');
    captionLines.push(post.hashtags.join(' '));
  }
  const caption = captionLines.join('\n');

  logger.debug('Caption prepared', {
    postId: post.id,
    captionLength: caption.length,
    hashtagCount: post.hashtags.length,
  });

  // Step 3: Call Blotato createPost
  const createParams = {
    account_id: igAccountId,
    text: caption,
    media_urls: mediaUrls.length > 0 ? mediaUrls : undefined,
    scheduled_at: post.scheduled_for || undefined,
    platform_specific: {
      // ASSUMPTION: Instagram-specific options
      // Blotato may support alt_text, carousel_order, etc.
      platform: 'instagram',
    },
  };

  logger.debug('Creating post on Blotato', {
    postId: post.id,
    mediaCount: mediaUrls.length,
    isScheduled: !!post.scheduled_for,
  });

  const blotatoResponse = await client.createPost(createParams);

  logger.info('Post created on Blotato', {
    postId: post.id,
    blotatoPostId: blotatoResponse.id,
    blotatoScheduleId: blotatoResponse.schedule_id,
    status: blotatoResponse.status,
  });

  return {
    blotato_post_id: blotatoResponse.id,
    blotato_schedule_id: blotatoResponse.schedule_id,
  };
}
