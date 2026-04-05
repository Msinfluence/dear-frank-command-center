/**
 * Post Assets — Storage helpers for rendered carousel/quote/mockup media
 * Handles uploading rendered buffers from the pipeline to public URLs
 */

import { getStorageClient } from "./client";
import { logger } from "@/lib/logger";

export interface RenderedAsset {
  buffer: Buffer;
  width: number;
  height: number;
  mimeType: string;
}

const BUCKET = "post-assets";

/**
 * Upload rendered post media (carousel slides, quote cards, etc.)
 * Each asset becomes a PNG file at path: `{postId}/slide-{i}.png`
 *
 * @param postId - The post UUID
 * @param renderedMedia - Array of rendered buffers with dimensions
 * @returns Array of public URLs (ordered to match input order)
 */
export async function uploadRenderedPostAssets(
  postId: string,
  renderedMedia: RenderedAsset[]
): Promise<string[]> {
  if (renderedMedia.length === 0) {
    logger.debug("storage.post_assets_empty", { postId });
    return [];
  }

  const storage = getStorageClient();
  const urls: string[] = [];

  try {
    for (let i = 0; i < renderedMedia.length; i++) {
      const asset = renderedMedia[i];
      const filename = `slide-${i}.png`;
      const path = `${postId}/${filename}`;

      const { publicUrl } = await storage.uploadBuffer(
        BUCKET,
        path,
        asset.buffer,
        asset.mimeType
      );

      urls.push(publicUrl);

      logger.debug("storage.post_asset_uploaded", {
        postId,
        index: i,
        width: asset.width,
        height: asset.height,
        size: asset.buffer.length,
      });
    }

    logger.info("storage.post_assets_uploaded", {
      postId,
      count: urls.length,
    });

    return urls;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("storage.post_assets_upload_failed", {
      postId,
      uploaded: urls.length,
      total: renderedMedia.length,
      error: message,
    });
    throw new Error(
      `Failed to upload ${renderedMedia.length} post assets for ${postId}: ${message}`
    );
  }
}

/**
 * Delete all assets for a post (cleanup on failure/deletion)
 *
 * @param postId - The post UUID
 */
export async function deletePostAssets(postId: string): Promise<void> {
  const storage = getStorageClient();
  await storage.deletePrefix(BUCKET, `${postId}/`);
  logger.debug("storage.post_assets_deleted", { postId });
}
