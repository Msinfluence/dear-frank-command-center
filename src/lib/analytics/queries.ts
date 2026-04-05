// Analytics query helpers — fetch and aggregate analytics data
import { getServerClient } from "@/lib/db/client";
import type {
  PageViewRollup,
  TopReferrer,
  TrafficSource,
  UtmCampaignPerformance,
  AnalyticsSummary,
} from "./types";

export type TimeRange = "7d" | "30d" | "90d";

function getDaysFromRange(range: TimeRange): number {
  return range === "7d" ? 7 : range === "30d" ? 30 : 90;
}

function getDateFilter(range: TimeRange): string {
  const days = getDaysFromRange(range);
  return `now() - interval '${days} days'`;
}

/**
 * Get page view rollups for a given time range
 */
export async function getPageViews(
  range: TimeRange = "30d"
): Promise<PageViewRollup[]> {
  const db = getServerClient();
  const dateFilter = getDateFilter(range);

  const { data, error } = await db
    .from("page_views_daily")
    .select("*")
    .gte("date", new Date(Date.now() - getDaysFromRange(range) * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0]
    )
    .order("date", { ascending: false });

  if (error) {
    console.error("Failed to fetch page views:", error);
    return [];
  }

  return (data || []).map((row: any) => ({
    date: row.date,
    path: row.path,
    views: row.views,
    unique_sessions: row.unique_sessions,
  }));
}

/**
 * Get top referrers for a given time range
 */
export async function getTopReferrers(
  range: TimeRange = "30d",
  limit: number = 10
): Promise<TopReferrer[]> {
  const db = getServerClient();
  const days = getDaysFromRange(range);
  const dateFilter = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await db
    .from("web_analytics_events")
    .select("referrer, session_id")
    .gte("created_at", dateFilter)
    .not("referrer", "is", null)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch referrers:", error);
    return [];
  }

  // Aggregate by referrer
  const referrerMap = new Map<string, { views: number; sessions: Set<string> }>();
  (data || []).forEach((row: any) => {
    if (row.referrer) {
      const entry = referrerMap.get(row.referrer) || { views: 0, sessions: new Set<string>() };
      entry.views += 1;
      entry.sessions.add(row.session_id);
      referrerMap.set(row.referrer, entry);
    }
  });

  return Array.from(referrerMap.entries())
    .map(([referrer, entry]) => ({
      referrer,
      views: entry.views,
      sessions: entry.sessions.size,
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, limit);
}

/**
 * Get UTM campaign performance
 */
export async function getUtmPerformance(
  range: TimeRange = "30d"
): Promise<UtmCampaignPerformance[]> {
  const db = getServerClient();
  const days = getDaysFromRange(range);
  const dateFilter = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await db
    .from("web_analytics_events")
    .select("utm_source, utm_medium, utm_campaign, session_id")
    .gte("created_at", dateFilter)
    .not("utm_source", "is", null);

  if (error) {
    console.error("Failed to fetch UTM performance:", error);
    return [];
  }

  const campaignMap = new Map<
    string,
    { views: number; sessions: Set<string>; pageCount: Map<string, number> }
  >();

  (data || []).forEach((row: any) => {
    if (row.utm_source) {
      const key = [row.utm_source, row.utm_medium, row.utm_campaign].filter(Boolean).join("|");
      const entry = campaignMap.get(key) || {
        views: 0,
        sessions: new Set<string>(),
        pageCount: new Map(),
      };
      entry.views += 1;
      entry.sessions.add(row.session_id);
      campaignMap.set(key, entry);
    }
  });

  return Array.from(campaignMap.entries())
    .map(([key, entry]) => {
      const [source, medium, campaign] = key.split("|");
      const avgDepth = entry.pageCount.size > 0
        ? Array.from(entry.pageCount.values()).reduce((a, b) => a + b, 0) / entry.sessions.size
        : 1;
      return {
        source: source || "direct",
        medium: medium || "direct",
        campaign: campaign || "direct",
        views: entry.views,
        sessions: entry.sessions.size,
        avg_session_depth: Math.round(avgDepth * 10) / 10,
      };
    })
    .sort((a, b) => b.views - a.views);
}

/**
 * Get traffic sources breakdown (source + medium)
 */
export async function getTrafficSources(
  range: TimeRange = "30d"
): Promise<TrafficSource[]> {
  const db = getServerClient();
  const days = getDaysFromRange(range);
  const dateFilter = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await db
    .from("web_analytics_events")
    .select("utm_source, utm_medium, session_id")
    .gte("created_at", dateFilter);

  if (error) {
    console.error("Failed to fetch traffic sources:", error);
    return [];
  }

  const sourceMap = new Map<string, { views: number; sessions: Set<string> }>();

  (data || []).forEach((row: any) => {
    const source = row.utm_source || "direct";
    const medium = row.utm_medium || "direct";
    const key = `${source}|${medium}`;
    const entry = sourceMap.get(key) || { views: 0, sessions: new Set<string>() };
    entry.views += 1;
    entry.sessions.add(row.session_id);
    sourceMap.set(key, entry);
  });

  const totalSessions = new Set<string>();
  (data || []).forEach((row: any) => totalSessions.add(row.session_id));

  return Array.from(sourceMap.entries())
    .map(([key, entry]) => {
      const [source, medium] = key.split("|");
      return {
        source,
        medium,
        views: entry.views,
        sessions: entry.sessions.size,
        conversion_rate: (entry.sessions.size / totalSessions.size) * 100,
      };
    })
    .sort((a, b) => b.views - a.views);
}

/**
 * Get comprehensive analytics summary
 */
export async function getAnalyticsSummary(
  range: TimeRange = "30d"
): Promise<AnalyticsSummary> {
  const db = getServerClient();
  const days = getDaysFromRange(range);
  const dateFilter = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const { data: events, error } = await db
    .from("web_analytics_events")
    .select("*")
    .gte("created_at", dateFilter);

  if (error) {
    console.error("Failed to fetch analytics summary:", error);
    return {
      total_views: 0,
      unique_sessions: 0,
      avg_session_depth: 0,
      bounce_rate: 0,
      top_pages: [],
      top_referrers: [],
      traffic_sources: [],
      utm_campaigns: [],
    };
  }

  const pageViews = await getPageViews(range);
  const topReferrers = await getTopReferrers(range, 5);
  const trafficSources = await getTrafficSources(range);
  const utmCampaigns = await getUtmPerformance(range);

  const eventList = events || [];
  const sessions = new Set(eventList.map((e: any) => e.session_id));
  const pageViewsPerSession = new Map<string, Set<string>>();

  eventList.forEach((e: any) => {
    if (!pageViewsPerSession.has(e.session_id)) {
      pageViewsPerSession.set(e.session_id, new Set());
    }
    pageViewsPerSession.get(e.session_id)?.add(e.path);
  });

  const avgSessionDepth =
    sessions.size > 0
      ? Array.from(pageViewsPerSession.values()).reduce((sum, paths) => sum + paths.size, 0) /
        sessions.size
      : 0;

  const topPages = pageViews
    .sort((a, b) => b.views - a.views)
    .slice(0, 5)
    .map((pv) => ({
      path: pv.path,
      views: pv.views,
      sessions: pv.unique_sessions,
    }));

  return {
    total_views: eventList.length,
    unique_sessions: sessions.size,
    avg_session_depth: Math.round(avgSessionDepth * 10) / 10,
    bounce_rate: 100 - (avgSessionDepth / 1) * 50, // Simplified: single-page sessions
    top_pages: topPages,
    top_referrers: topReferrers,
    traffic_sources: trafficSources,
    utm_campaigns: utmCampaigns,
  };
}
