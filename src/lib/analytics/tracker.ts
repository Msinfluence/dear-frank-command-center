// Server-side event tracking helper
import { createHash } from "crypto";
import { getServerClient } from "@/lib/db/client";
import { parseUtmFromUrl } from "./utm";
import type { WebAnalyticsEvent } from "@/lib/db/types";

interface TrackingContext {
  userAgent?: string;
  ip?: string;
  referrer?: string;
  url?: string;
}

/**
 * Generate a session ID from IP and user agent
 * Used as a fallback for anonymous tracking
 */
function generateSessionId(context: TrackingContext): string {
  const components = [context.ip || "unknown", context.userAgent || "unknown"];
  const combined = components.join("|");
  return createHash("sha256").update(combined).digest("hex").substring(0, 32);
}

/**
 * Extract UTM parameters from referrer or request URL
 */
function extractUtm(context: TrackingContext): Record<string, string | null> {
  const urlToCheck = context.url || context.referrer;
  if (!urlToCheck) {
    return {
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      utm_content: null,
    };
  }

  const utm = parseUtmFromUrl(urlToCheck);
  return {
    utm_source: utm.source,
    utm_medium: utm.medium,
    utm_campaign: utm.campaign,
    utm_content: utm.content,
  };
}

/**
 * Server-side event tracking
 * Writes events to web_analytics_events table
 *
 * @param eventName - e.g., "page_view", "cta_click", "form_submit"
 * @param path - URL path (e.g., "/blog/post-title")
 * @param context - Request context with optional userAgent, ip, referrer, url
 * @param properties - Additional event properties (optional JSONB)
 */
export async function trackEvent(
  eventName: string,
  path: string,
  context: TrackingContext = {},
  properties: Record<string, unknown> = {}
): Promise<void> {
  const db = getServerClient();
  const sessionId = generateSessionId(context);
  const utm = extractUtm(context);

  try {
    await db.from("web_analytics_events").insert({
      event_name: eventName,
      path,
      referrer: context.referrer || null,
      utm_source: utm.utm_source,
      utm_medium: utm.utm_medium,
      utm_campaign: utm.utm_campaign,
      utm_content: utm.utm_content,
      session_id: sessionId,
      properties,
    });
  } catch (error) {
    // Silently fail to avoid breaking request handling
    console.warn("Failed to track analytics event:", error);
  }
}

/**
 * Track a page view with automatic header extraction
 * Useful in API routes that have access to the request object
 */
export async function trackPageView(
  path: string,
  request?: Request,
  properties?: Record<string, unknown>
): Promise<void> {
  const context: TrackingContext = {};

  if (request) {
    context.userAgent = request.headers.get("user-agent") || undefined;
    context.ip = request.headers.get("x-forwarded-for") || request.headers.get("cf-connecting-ip") || undefined;
    context.referrer = request.headers.get("referer") || undefined;
    context.url = request.url;
  }

  return trackEvent("page_view", path, context, properties);
}
