// Web analytics type definitions
export interface UtmParams {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  content: string | null;
}

export interface AnalyticsEvent {
  event_name: string;
  path: string;
  referrer?: string;
  utm?: UtmParams;
  properties?: Record<string, unknown>;
  session_id?: string;
}

export interface PageViewRollup {
  date: string;
  path: string;
  views: number;
  unique_sessions: number;
}

export interface TrafficSource {
  source: string;
  medium: string;
  views: number;
  sessions: number;
  conversion_rate: number;
}

export interface UtmCampaignPerformance {
  source: string;
  medium: string;
  campaign: string;
  views: number;
  sessions: number;
  avg_session_depth: number;
}

export interface TopReferrer {
  referrer: string;
  views: number;
  sessions: number;
}

export interface AnalyticsSummary {
  total_views: number;
  unique_sessions: number;
  avg_session_depth: number;
  bounce_rate: number;
  top_pages: Array<{ path: string; views: number; sessions: number }>;
  top_referrers: TopReferrer[];
  traffic_sources: TrafficSource[];
  utm_campaigns: UtmCampaignPerformance[];
}
