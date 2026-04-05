/**
 * Blotato Integration Module
 * Public API for posting to Instagram via Blotato
 */

// Client & error handling
export { BlotatoClient, BlotatoError } from './client';
export type {
  BlotatoUser,
  BlotatoAccount,
  PresignedUploadUrl,
  BlotatoSource,
  BlotatoCreatePostResponse,
  BlotatoPostStatus,
  BlotatoCreatePostParams,
} from './client';

// Media upload utilities
export { uploadMediaFromUrl, uploadMediaFromBuffer } from './upload';

// Metrics
export { pullMetricsForPost } from './metrics-puller';

// High-level publishing
export { publishPostToInstagram } from './post-publisher';
export type { PublishResult } from './post-publisher';
