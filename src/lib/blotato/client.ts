/**
 * Blotato API Client
 * Typed HTTP wrapper for Blotato's REST API (https://backend.blotato.com/v2)
 * Handles auth, retries, error handling, and type safety for all Blotato endpoints.
 */

import { logger } from '../logger';

// =========================================================================
// CUSTOM ERROR CLASS
// =========================================================================

export class BlotatoError extends Error {
  constructor(
    public status: number,
    public body: unknown,
    message?: string,
  ) {
    super(message || `Blotato API error: ${status}`);
    this.name = 'BlotatoError';
  }
}

// =========================================================================
// RESPONSE TYPES
// =========================================================================

// ASSUMPTION: Blotato user/profile endpoint returns basic account info + API status
export interface BlotatoUser {
  id: string;
  email: string;
  name: string;
  subscription_status: 'active' | 'trial' | 'inactive';
}

// ASSUMPTION: Blotato accounts (connected social media accounts)
export interface BlotatoAccount {
  id: string;
  platform: string; // 'twitter', 'instagram', 'facebook', etc.
  display_name: string;
  username: string;
  connected_at: string;
  subaccounts?: Array<{ id: string; name: string; type: string }>;
}

// ASSUMPTION: Presigned upload response (for direct S3 uploads)
export interface PresignedUploadUrl {
  presigned_url: string;
  public_url: string;
  expires_at: string;
}

// ASSUMPTION: Media source registration (from public URL)
export interface BlotatoSource {
  id: string;
  url: string;
  status: 'pending' | 'ready' | 'failed';
  media_url?: string;
  created_at: string;
}

// ASSUMPTION: Create post response
export interface BlotatoCreatePostResponse {
  id: string;
  status: 'published' | 'scheduled' | 'queued';
  schedule_id?: string;
  platform: string;
  account_id: string;
  published_at?: string;
  scheduled_for?: string;
}

// ASSUMPTION: Post status / metrics response
export interface BlotatoPostStatus {
  id: string;
  status: 'published' | 'scheduled' | 'queued' | 'failed';
  published_at?: string;
  scheduled_for?: string;
  platform_post_id?: string;
  platform_url?: string;
  metrics?: {
    reach?: number;
    impressions?: number;
    likes?: number;
    saves?: number;
    comments?: number;
    shares?: number;
    profile_visits?: number;
    link_clicks?: number;
  };
}

// =========================================================================
// REQUEST TYPES
// =========================================================================

export interface BlotatoCreatePostParams {
  account_id: string;
  text: string;
  media_urls?: string[];
  scheduled_at?: string; // ISO 8601 for scheduled posts
  platform_specific?: Record<string, unknown>; // e.g. Instagram-specific fields
}

// =========================================================================
// CLIENT CLASS
// =========================================================================

export class BlotatoClient {
  private baseUrl = 'https://backend.blotato.com/v2';
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.BLOTATO_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('BLOTATO_API_KEY environment variable is not set');
    }
  }

  /**
   * GET /users/me
   * Verify API key and get authenticated user info
   */
  async getUser(): Promise<BlotatoUser> {
    return this.request<BlotatoUser>('GET', '/users/me');
  }

  /**
   * GET /accounts?platform=:platform
   * List connected social media accounts, optionally filtered by platform
   */
  async listAccounts(platform?: string): Promise<BlotatoAccount[]> {
    const params = new URLSearchParams();
    if (platform) params.append('platform', platform);
    const qs = params.toString();
    return this.request<BlotatoAccount[]>('GET', `/accounts${qs ? '?' + qs : ''}`);
  }

  /**
   * POST /media/uploads/presigned
   * Get a presigned S3 URL for direct media upload
   */
  async createPresignedUploadUrl(contentType: string): Promise<PresignedUploadUrl> {
    return this.request<PresignedUploadUrl>('POST', '/media/uploads/presigned', {
      content_type: contentType,
    });
  }

  /**
   * POST /media/sources
   * Register a public URL as a media source (Blotato will fetch and cache it)
   */
  async createSource(url: string): Promise<BlotatoSource> {
    return this.request<BlotatoSource>('POST', '/media/sources', { url });
  }

  /**
   * GET /media/sources/:id
   * Poll source status until ready or failed
   */
  async getSourceStatus(sourceId: string): Promise<BlotatoSource> {
    return this.request<BlotatoSource>('GET', `/media/sources/${sourceId}`);
  }

  /**
   * POST /posts
   * Create and schedule/publish a post to a social account
   */
  async createPost(params: BlotatoCreatePostParams): Promise<BlotatoCreatePostResponse> {
    return this.request<BlotatoCreatePostResponse>('POST', '/posts', params);
  }

  /**
   * GET /posts/:id
   * Get post status and (after a delay) performance metrics
   */
  async getPostStatus(postId: string): Promise<BlotatoPostStatus> {
    return this.request<BlotatoPostStatus>('GET', `/posts/${postId}`);
  }

  /**
   * DELETE /schedules/:id
   * Cancel a scheduled post
   */
  async deleteSchedule(scheduleId: string): Promise<void> {
    await this.request('DELETE', `/schedules/${scheduleId}`);
  }

  // =========================================================================
  // PRIVATE: HTTP TRANSPORT WITH RETRY
  // =========================================================================

  private async request<T = unknown>(
    method: 'GET' | 'POST' | 'DELETE',
    endpoint: string,
    body?: unknown,
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const maxRetries = 3;
    let lastError: unknown;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const response = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            'blotato-api-key': this.apiKey,
          },
          body: body ? JSON.stringify(body) : undefined,
        });

        // Success: 2xx
        if (response.ok) {
          if (method === 'DELETE') {
            return undefined as T;
          }
          return response.json() as Promise<T>;
        }

        const responseBody = await response.text();
        let parsedBody: unknown;
        try {
          parsedBody = JSON.parse(responseBody);
        } catch {
          parsedBody = responseBody;
        }

        // Rate limit or server error: retry with backoff
        if (response.status === 429 || response.status >= 500) {
          lastError = new BlotatoError(response.status, parsedBody);
          if (attempt < maxRetries - 1) {
            const backoffMs = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
            await new Promise(resolve => setTimeout(resolve, backoffMs));
            continue;
          }
        }

        // Other client errors: fail immediately
        throw new BlotatoError(response.status, parsedBody);
      } catch (err) {
        if (err instanceof BlotatoError) {
          lastError = err;
          // Don't retry on non-retryable status codes
          if (err.status < 500 && err.status !== 429) {
            throw err;
          }
        } else {
          lastError = err;
          // Network error: retry
          if (attempt < maxRetries - 1) {
            const backoffMs = Math.pow(2, attempt) * 1000;
            await new Promise(resolve => setTimeout(resolve, backoffMs));
            continue;
          }
        }
      }
    }

    // Exhausted retries
    logger.error('Blotato API request failed after retries', {
      method,
      endpoint,
      error: lastError,
    });
    throw lastError;
  }
}
