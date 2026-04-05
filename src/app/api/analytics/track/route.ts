// POST /api/analytics/track — Accept and log analytics events
import { trackEvent } from "@/lib/analytics/tracker";
import { parseUtmFromUrl } from "@/lib/analytics/utm";

interface TrackRequest {
  event_name: string;
  path: string;
  properties?: Record<string, unknown>;
}

export async function POST(request: Request) {
  try {
    const body: TrackRequest = await request.json();

    const { event_name, path, properties = {} } = body;

    if (!event_name || !path) {
      return Response.json(
        { error: "event_name and path are required" },
        { status: 400 }
      );
    }

    // Extract context from request headers
    const userAgent = request.headers.get("user-agent") || undefined;
    const ip = request.headers.get("x-forwarded-for") || request.headers.get("cf-connecting-ip") || undefined;
    const referrer = request.headers.get("referer") || undefined;
    const url = request.url;

    // Track the event
    await trackEvent(event_name, path, { userAgent, ip, referrer, url }, properties);

    return Response.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Analytics tracking error:", error);
    return Response.json(
      { error: "Failed to track event" },
      { status: 500 }
    );
  }
}
