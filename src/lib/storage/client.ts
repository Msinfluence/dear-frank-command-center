/**
 * StorageClient — Supabase Storage abstraction
 * Handles uploads/downloads/deletions across buckets with proper error handling
 */

import { getServerClient } from "@/lib/db/client";
import { logger } from "@/lib/logger";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface UploadResult {
  path: string;
  publicUrl: string;
}

export interface StorageObject {
  name: string;
  size: number;
  created_at: string;
}

/**
 * StorageClient wraps Supabase Storage operations
 */
export class StorageClient {
  private client: SupabaseClient;

  constructor() {
    this.client = getServerClient();
  }

  /**
   * Upload a Buffer to Supabase Storage
   * Automatically generates a public URL and handles errors gracefully
   *
   * @param bucket - Bucket name (e.g., "post-assets")
   * @param path - File path (e.g., "post-123/slide-0.png")
   * @param buffer - File contents
   * @param contentType - MIME type (e.g., "image/png")
   * @returns Upload result with path and public URL
   */
  async uploadBuffer(
    bucket: string,
    path: string,
    buffer: Buffer,
    contentType: string
  ): Promise<UploadResult> {
    try {
      const { error } = await this.client.storage
        .from(bucket)
        .upload(path, buffer, {
          contentType,
          upsert: true, // Idempotent: overwrite if exists
        });

      if (error) {
        logger.error("storage.upload_failed", {
          bucket,
          path,
          error: error.message,
        });
        throw error;
      }

      const publicUrl = this.getPublicUrl(bucket, path);

      logger.debug("storage.buffer_uploaded", {
        bucket,
        path,
        size: buffer.length,
        contentType,
      });

      return { path, publicUrl };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error("storage.upload_buffer_exception", {
        bucket,
        path,
        error: message,
      });
      throw new Error(`Failed to upload buffer to ${bucket}/${path}: ${message}`);
    }
  }

  /**
   * Get the public URL for a file in storage
   * (Supabase Storage URLs follow a predictable format)
   *
   * @param bucket - Bucket name
   * @param path - File path
   * @returns Public URL
   */
  getPublicUrl(bucket: string, path: string): string {
    const url = this.client.storage.from(bucket).getPublicUrl(path);
    return url.data.publicUrl;
  }

  /**
   * Delete a file from storage
   *
   * @param bucket - Bucket name
   * @param path - File path
   */
  async delete(bucket: string, path: string): Promise<void> {
    try {
      const { error } = await this.client.storage.from(bucket).remove([path]);

      if (error) {
        logger.warn("storage.delete_failed", {
          bucket,
          path,
          error: error.message,
        });
        // Don't throw — deleting non-existent files is not critical
        return;
      }

      logger.debug("storage.deleted", { bucket, path });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.warn("storage.delete_exception", {
        bucket,
        path,
        error: message,
      });
      // Don't throw — log and continue
    }
  }

  /**
   * List all files in a bucket with optional prefix
   *
   * @param bucket - Bucket name
   * @param prefix - Optional path prefix (e.g., "post-123/")
   * @returns Array of storage objects
   */
  async listInBucket(
    bucket: string,
    prefix?: string
  ): Promise<StorageObject[]> {
    try {
      const { data, error } = await this.client.storage
        .from(bucket)
        .list(prefix, {
          limit: 1000,
          sortBy: { column: "created_at", order: "desc" },
        });

      if (error) {
        logger.error("storage.list_failed", {
          bucket,
          prefix,
          error: error.message,
        });
        throw error;
      }

      return (data ?? []).map((obj) => ({
        name: obj.name,
        size: obj.metadata?.size ?? 0,
        created_at: obj.created_at ?? "",
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error("storage.list_exception", {
        bucket,
        prefix,
        error: message,
      });
      throw new Error(
        `Failed to list ${bucket}${prefix ? "/" + prefix : ""}: ${message}`
      );
    }
  }

  /**
   * Delete all files under a prefix (folder)
   * Useful for cleaning up post assets or user uploads
   *
   * @param bucket - Bucket name
   * @param prefix - Path prefix (e.g., "post-123/")
   */
  async deletePrefix(bucket: string, prefix: string): Promise<void> {
    try {
      const files = await this.listInBucket(bucket, prefix);
      if (files.length === 0) {
        logger.debug("storage.delete_prefix_empty", { bucket, prefix });
        return;
      }

      const paths = files.map((f) => `${prefix}${f.name}`);
      const { error } = await this.client.storage.from(bucket).remove(paths);

      if (error) {
        logger.warn("storage.delete_prefix_failed", {
          bucket,
          prefix,
          count: paths.length,
          error: error.message,
        });
        return;
      }

      logger.debug("storage.delete_prefix_success", {
        bucket,
        prefix,
        count: paths.length,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.warn("storage.delete_prefix_exception", {
        bucket,
        prefix,
        error: message,
      });
    }
  }
}

/**
 * Singleton instance (lazy-initialized)
 */
let _instance: StorageClient | null = null;

export function getStorageClient(): StorageClient {
  if (!_instance) {
    _instance = new StorageClient();
  }
  return _instance;
}
