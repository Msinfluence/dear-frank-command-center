// UTM parameter parsing and building utilities
import type { UtmParams } from "./types";

export const DEAR_FRANK_CAMPAIGNS = {
  IG_BIO: { source: "instagram", medium: "bio", campaign: "profile_link" },
  IG_STORIES: { source: "instagram", medium: "stories", campaign: "story_sticker" },
  IG_POSTS: { source: "instagram", medium: "feed", campaign: "organic_post" },
  IG_REELS: { source: "instagram", medium: "reels", campaign: "reel_engagement" },
  EMAIL_NEWSLETTER: { source: "email", medium: "newsletter", campaign: "weekly_digest" },
  EMAIL_SEQUENCE: { source: "email", medium: "automation", campaign: "welcome_series" },
  NEWSLETTER_REFERRAL: { source: "newsletter", medium: "link", campaign: "partner_feature" },
} as const;

/**
 * Parse UTM parameters from a URL string
 * Returns an object with source, medium, campaign, content (all nullable)
 */
export function parseUtmFromUrl(url: string): UtmParams {
  try {
    const urlObj = new URL(url, "https://placeholder.com");
    return {
      source: urlObj.searchParams.get("utm_source"),
      medium: urlObj.searchParams.get("utm_medium"),
      campaign: urlObj.searchParams.get("utm_campaign"),
      content: urlObj.searchParams.get("utm_content"),
    };
  } catch {
    return { source: null, medium: null, campaign: null, content: null };
  }
}

/**
 * Append UTM parameters to a URL
 * Only includes non-null values
 */
export function appendUtm(baseUrl: string, utm: Partial<UtmParams>): string {
  try {
    const url = new URL(baseUrl);
    if (utm.source) url.searchParams.set("utm_source", utm.source);
    if (utm.medium) url.searchParams.set("utm_medium", utm.medium);
    if (utm.campaign) url.searchParams.set("utm_campaign", utm.campaign);
    if (utm.content) url.searchParams.set("utm_content", utm.content);
    return url.toString();
  } catch {
    return baseUrl;
  }
}

/**
 * Build a full UTM-tagged URL for a Dear Frank campaign
 */
export function buildCampaignUrl(
  baseUrl: string,
  campaign: keyof typeof DEAR_FRANK_CAMPAIGNS,
  content?: string
): string {
  const utm = DEAR_FRANK_CAMPAIGNS[campaign];
  return appendUtm(baseUrl, {
    source: utm.source,
    medium: utm.medium,
    campaign: utm.campaign,
    content,
  });
}
