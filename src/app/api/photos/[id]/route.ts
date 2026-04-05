import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";
import { getStorageClient } from "@/lib/storage/client";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// PATCH /api/photos/[id] — update tags, caption_hint, or is_available
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const db = getServerClient();
  const updates: Record<string, unknown> = {};

  if (body.tags !== undefined) updates.tags = body.tags;
  if (body.caption_hint !== undefined) updates.caption_hint = body.caption_hint;
  if (body.is_available !== undefined) updates.is_available = body.is_available;

  const { data, error } = await db
    .from("frank_photos")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    logger.error("photos.update_failed", { id, error: error.message });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// DELETE /api/photos/[id] — delete photo and storage file
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const db = getServerClient();
  const storage = getStorageClient();

  const { data: photo, error: selectError } = await db
    .from("frank_photos")
    .select("storage_path")
    .eq("id", id)
    .single();

  if (selectError || !photo) {
    logger.error("photos.delete_not_found", { id, error: selectError?.message });
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  // Delete from storage
  try {
    await storage.delete("frank-photos", photo.storage_path);
  } catch (err) {
    logger.warn("photos.storage_delete_failed", { id, path: photo.storage_path });
    // Continue anyway
  }

  // Delete from DB
  const { error: deleteError } = await db.from("frank_photos").delete().eq("id", id);

  if (deleteError) {
    logger.error("photos.delete_failed", { id, error: deleteError.message });
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  logger.info("photos.deleted", { id, path: photo.storage_path });
  return NextResponse.json({ success: true });
}
