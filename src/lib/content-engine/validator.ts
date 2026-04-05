import { BANNED_PHRASES, WARNING_PATTERNS } from "@/lib/brand/voice";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate caption and hashtags against brand guidelines and Instagram limits.
 * Returns validation result with errors (hard fail) and warnings (soft).
 */
export function validateCaption(
  caption: string,
  hashtags: string[],
  _pillar: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check caption length (Instagram limit ~2200 chars)
  const captionLength = caption.length;
  if (captionLength < 10) {
    errors.push(
      `Caption too short (${captionLength} chars). Minimum 10 characters.`
    );
  }
  if (captionLength > 2200) {
    errors.push(
      `Caption too long (${captionLength} chars). Instagram limit is 2200 characters.`
    );
  }

  // Check for banned phrases (hard fail)
  const lowerCaption = caption.toLowerCase();
  for (const phrase of BANNED_PHRASES) {
    if (lowerCaption.includes(phrase.toLowerCase())) {
      errors.push(`Banned phrase detected: "${phrase}"`);
    }
  }

  // Check for warning patterns (soft)
  for (const pattern of WARNING_PATTERNS) {
    if (pattern.test(caption)) {
      warnings.push(`Warning pattern detected: ${pattern.source}`);
    }
  }

  // Validate hashtag count (5-30 for Instagram best practice)
  if (hashtags.length < 5) {
    warnings.push(`Only ${hashtags.length} hashtags. Aim for 5-10 for better reach.`);
  }
  if (hashtags.length > 30) {
    errors.push(
      `Too many hashtags (${hashtags.length}). Instagram recommends max 30, and we cap at 15 per pillar strategy.`
    );
  }

  // Validate hashtag format
  for (const tag of hashtags) {
    if (!tag.startsWith("#")) {
      errors.push(`Hashtag missing #: "${tag}"`);
    }
    if (tag.includes(" ")) {
      errors.push(`Hashtag contains space: "${tag}"`);
    }
    if (tag.length < 2) {
      errors.push(`Hashtag too short: "${tag}"`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
