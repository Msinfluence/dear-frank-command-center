/**
 * Blotato Media Upload Utilities
 * Handles uploading images/videos from public URLs or local buffers
 */

import { BlotatoClient, BlotatoError } from './client';
import { logger } from '../logger';

const POLL_INTERVAL_MS = 500;
const MAX_POLL_ATTEMPTS = 60; // 30 seconds total

/**
 * uploadMediaFromUrl
 * Registers a public URL with Blotato, polls until ready, returns the Blotato media URL
 *
 * @throws BlotatoError if the source fails or polling times out
 */
export async function uploadMediaFromUrl(
  client: BlotatoClient,
  publicUrl: string,
): Promise<string> {
  logger.debug('Creating Blotato source from public URL', { publicUrl });

  const source = await client.createSource(publicUrl);
  logger.debug('Source created', { sourceId: source.id, status: source.status });

  // Poll until ready or failed
  let attempts = 0;
  let currentStatus = source;

  while (attempts < MAX_POLL_ATTEMPTS) {
    if (currentStatus.status === 'ready') {
      if (!currentStatus.media_url) {
        throw new BlotatoError(500, { error: 'Source ready but no media_url' });
      }
      logger.info('Media source ready', { sourceId: source.id, mediaUrl: currentStatus.media_url });
      return currentStatus.media_url;
    }

    if (currentStatus.status === 'failed') {
      throw new BlotatoError(400, { error: 'Media source failed to process' });
    }

    attempts++;
    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS));
    currentStatus = await client.getSourceStatus(source.id);
  }

  throw new BlotatoError(408, { error: 'Media source polling timeout' });
}

/**
 * uploadMediaFromBuffer
 * Gets a presigned S3 URL, uploads the buffer directly, returns the public URL
 *
 * Useful for locally-generated images (rendered carousels, quote cards, etc.)
 *
 * @throws BlotatoError if upload fails
 */
export async function uploadMediaFromBuffer(
  client: BlotatoClient,
  buffer: Buffer,
  mimeType: string,
): Promise<string> {
  logger.debug('Getting presigned upload URL', { mimeType, size: buffer.length });

  const presigned = await client.createPresignedUploadUrl(mimeType);
  logger.debug('Presigned URL obtained', { publicUrl: presigned.public_url });

  // Upload directly to S3
  const uploadResponse = await fetch(presigned.presigned_url, {
    method: 'PUT',
    headers: {
      'Content-Type': mimeType,
    },
    body: buffer,
  });

  if (!uploadResponse.ok) {
    const msg = await uploadResponse.text();
    logger.error('S3 upload failed', {
      status: uploadResponse.status,
      message: msg,
    });
    throw new BlotatoError(uploadResponse.status, { error: 'S3 upload failed' });
  }

  logger.info('Media uploaded to S3', { publicUrl: presigned.public_url });
  return presigned.public_url;
}
