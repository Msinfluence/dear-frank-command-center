// Analytics module — single source of exports
export { trackEvent, trackPageView } from "./tracker";
export { parseUtmFromUrl, appendUtm, buildCampaignUrl, DEAR_FRANK_CAMPAIGNS } from "./utm";
export {
  getPageViews,
  getTopReferrers,
  getUtmPerformance,
  getTrafficSources,
  getAnalyticsSummary,
  type TimeRange,
} from "./queries";

export type { AnalyticsEvent, UtmParams, PageViewRollup, TrafficSource, AnalyticsSummary } from "./types";
