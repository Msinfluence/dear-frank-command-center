import { BRAND_HASHTAGS_BY_PILLAR } from "@/lib/brand/voice";

/**
 * Build final hashtag list by combining pillar-fixed hashtags with AI suggestions.
 * Deduplicates, prioritises fixed tags, and caps at 15 total.
 */
export function buildHashtags(pillarSlug: string, aiSuggested: string[]): string[] {
  // Get pillar-specific fixed hashtags
  const fixedTags = BRAND_HASHTAGS_BY_PILLAR[pillarSlug] || [];

  // Normalize: ensure all start with # and lowercase for deduplication
  const normalizeTag = (tag: string): string => {
    const cleaned = tag.startsWith("#") ? tag : `#${tag}`;
    return cleaned.toLowerCase();
  };

  const normalizedFixed = fixedTags.map(normalizeTag);
  const normalizedAi = aiSuggested.map(normalizeTag);

  // Deduplicate: use Set with normalized tags, preserving order
  const seenTags = new Set<string>();
  const finalTags: string[] = [];

  // First: add fixed pillar tags
  for (const tag of normalizedFixed) {
    if (!seenTags.has(tag)) {
      seenTags.add(tag);
      finalTags.push(tag);
    }
  }

  // Then: add AI suggestions to fill up to 15
  for (const tag of normalizedAi) {
    if (finalTags.length >= 15) break;
    if (!seenTags.has(tag)) {
      seenTags.add(tag);
      finalTags.push(tag);
    }
  }

  return finalTags;
}
