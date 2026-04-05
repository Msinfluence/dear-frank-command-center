import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";
import { getStorageClient } from "@/lib/storage/client";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// GET /api/photos — list all frank photos with optional filters
export async function GET(req: Request) {
  const url = new URL(req.url);
  const available = url.searchParams.get("available");
  const used = url.searchParams.get("used");
  const tag = url.searchParams.get("tag");

  const db = getServerClient();
  let query = db.from("frank_photos").select("*").order("uploaded_at", { ascending: false });

  if (available === "true") {
    query = query.eq("is_available", true);
  }

  if (used === "true") {
    query = query.gt("used_count", 0);
  } else if (used === "false") {
    query = query.eq("used_count", 0);
  }

  const { data, error } = await query;
  if (error) {
    logger.error("photos.list_failed", { error: error.message });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const photos = data ?? [];

  if (tag) {
    const filtered = photos.filter((p) => p.tags && p.tags.includes(tag));
    return NextResponse.json({ photos: filtered });
  }

  return NextResponse.json({ photos });
}

// POST /api/photos — upload one or more photos
export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (!files.length) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const db = getServerClient();
    const storage = getStorageClient();
    const uploaded = [];

    for (const file of files) {
      try {
        const buffer = Buffer.from(await file.arrayBuffer());
        const timestamp = Date.now();
        const safeName = file.name.replace(/[^a-z0-9._-]/gi, "_").toLowerCase();
        const path = `frank/${timestamp}-${safeName}`;

        const { publicUrl } = await storage.uploadBuffer(
          "frank-photos",
          path,
          buffer,
          file.type || "image/jpeg"
        );

        const { data: photo, error: insertError } = await db
          .from("frank_photos")
          .insert({
            storage_path: path,
            public_url: publicUrl,
            tags: [],
            caption_hint: null,
            uploaded_at: new Date().toISOString(),
            used_count: 0,
            last_used_at: null,
            is_available: true,
          })
          .select()
          .single();

        if (insertError) {
          logger.error("photos.insert_failed", { file: file.name, error: insertError.message });
          continue;
        }

        uploaded.push(photo);
        logger.info("photos.uploaded", { file: file.name, id: photo.id });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        logger.error("photos.upload_error", { file: file.name, error: message });
      }
    }

    if (!uploaded.length) {
      return NextResponse.json({ error: "Failed to upload any files" }, { status: 500 });
    }

    return NextResponse.json({ photos: uploaded, count: uploaded.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("photos.route_error", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
