// GET /api/posts — list posts for the dashboard
import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const limit = Number(url.searchParams.get("limit") ?? 50);

  const db = getServerClient();
  let query = db
    .from("posts")
    .select("*, pillars(name, slug)")
    .order("scheduled_for", { ascending: false, nullsFirst: false })
    .limit(limit);

  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ posts: data });
}
