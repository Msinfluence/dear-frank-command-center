/**
 * Frank Photos — Storage helpers for user-uploaded Frank photos
 * Handles uploading photos and managing the frank_photos table
 */

import { randomUUID } from "crypto";
import { getServerClient } from "@/lib/db/client";
import { getStorageClient } from "./client";
import { logger } from "@/lib/logger";
import type { FrankPhoto } from "@/lib/db/types";

const BUCKET = "frank-photos";

export interface FrankPhotoUploadResult {
  id: string;
  publicUrl: string;
  storagePath: string;
}

/**
 * Upload a Frank photo and create a record in frank_photos table
 *
 * @param file - File content (Buffer or File)
 * @param filename - Original filename (used for content-addressable path)
 * @param tags - Array of tags (e.g., ["happy", "outdoor"])
 * @param captionHint - Optional hint for AI when generating captions
 * @returns Upload result with photo ID and public URL
 */
export async function uploadFrankPhoto(
  file: Buffer | File,
  filename: string,
  tags: string[],
  captionHint?: string
): Promise<FrankPhotoUploadResult> {
  const db = getServerClient();
  const storage = getStorageClient();

  try {
    // Convert File to Buffer if needed
    let buffer: Buffer;
    let contentType = "image/jpeg";

    if (file instanceof File) {
      const bytes = await file.arrayBuffer();
      buffer = Buffer.from(bytes);
      contentType = file.type || "image/jpeg";
    } else {
      buffer = file;
    }

    // Generate content-addressable path: {uuid}-{filename}
    const photoUuid = randomUUID();
    const sanitizedFilename = filename
      .replace(/[^a-z0-9._-]/gi, "-")
      .toLowerCase();
    const storagePath = `${photoUuid}-${sanitizedFilename}`;

    // Upload to storage
    const { publicUrl } = await storage.uploadBuffer(
      BUCKET,
      storagePath,
      buffer,
      contentType
    );

    // Create frank_photos record
    const { data: photo, error } = await db
      .from("frank_photos")
      .insert({
        storage_path: storagePath,
        public_url: publicUrl,
        tags,
        caption_hint: captionHint || null,
        is_available: true,
      })
      .select()
      .single();

    if (error || !photo) {
      logger.error("storage.frank_photo_insert_failed", {
        storagePath,
        error: error?.message,
      });
      // Cleanup storage on DB failure
      await storage.delete(BUCKET, storagePath);
      throw new Error(
        `Failed to create frank_photos record: ${error?.message}`
      );
    }

    logger.info("storage.frank_photo_uploaded", {
      photoId: photo.id,
      storagePath,
      size: buffer.length,
      tags,
    });

    return {
      id: photo.id,
      publicUrl,
      storagePath,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("storage.frank_photo_upload_failed", {
      filename,
      tags,
      error: message,
    });
    throw new Error(`Failed to upload Frank photo: ${message}`);
  }
}

/**
 * Delete a Frank photo from storage and mark as unavailable
 * Soft-deletes the DB record to preserve history
 *
 * @param photoId - The photo UUID
 */
export async function deleteFrankPhoto(photoId: string): Promise<void> {
  const db = getServerClient();
  const storage = getStorageClient();

  try {
    // Fetch the photo to get storage path
    const { data: photo, error: fetchError } = await db
      .from("frank_photos")
      .select("storage_path")
      .eq("id", photoId)
      .single();

    if (fetchError || !photo) {
      logger.warn("storage.frank_photo_not_found", { photoId });
      return;
    }

    // Delete from storage
    await storage.delete(BUCKET, photo.storage_path);

    // Mark as unavailable in DB (soft delete)
    const { error: updateError } = await db
      .from("frank_photos")
      .update({ is_available: false })
      .eq("id", photoId);

    if (updateError) {
      logger.error("storage.frank_photo_mark_unavailable_failed", {
        photoId,
        error: updateError.message,
      });
      throw updateError;
    }

    logger.debug("storage.frank_photo_deleted", { photoId });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("storage.frank_photo_delete_failed", {
      photoId,
      error: message,
    });
    throw new Error(`Failed to delete Frank photo ${photoId}: ${message}`);
  }
}

export interface ListFrankPhotosFilter {
  tag?: string;
  available?: boolean;
}

/**
 * List Frank photos with optional filtering
 *
 * @param filter - Optional filter criteria
 * @returns Array of FrankPhoto records
 */
export async function listFrankPhotos(
  filter?: ListFrankPhotosFilter
): Promise<FrankPhoto[]> {
  const db = getServerClient();

  try {
    let query = db
      .from("frank_photos")
      .select("*")
      .order("uploaded_at", { ascending: false });

    if (filter?.available !== undefined) {
      query = query.eq("is_available", filter.available);
    }

    const { data: photos, error } = await query;

    if (error) {
      logger.error("storage.frank_photos_list_failed", {
        error: error.message,
      });
      throw error;
    }

    // Filter by tag if provided (tags is array)
    let results = (photos ?? []) as FrankPhoto[];
    if (filter?.tag) {
      results = results.filter((p) => p.tags.includes(filter.tag!));
    }

    logger.debug("storage.frank_photos_listed", { count: results.length });

    return results;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("storage.frank_photos_list_exception", { error: message });
    throw new Error(`Failed to list Frank photos: ${message}`);
  }
}
