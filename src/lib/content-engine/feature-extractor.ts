import { format } from "date-fns";
import type { PostFeatures, CaptionLengthBucket, HookPattern } from "@/lib/db/types";

/**
 * Extract features from a generated caption and metadata.
 * Produces a PostFeatures object for the Learn/Adapt engine.
 */
export function extractFeatures(
  caption: string,
  hashtags: string[],
  scheduledFor: Date | string
): PostFeatures {
  const captionLength = caption.length;
  const captionLengthBucket = getCaptionLengthBucket(captionLength);
  const captionTone = analyzeCaptionTone(caption);
  const hookPattern = analyzeHookPattern(caption);
  const hasQuestion = caption.includes("?");
  const hasCta = analyzeCta(caption);
  const hashtagCount = hashtags.length;

  // Parse scheduled_for in UK timezone using Intl API
  const scheduledDate = typeof scheduledFor === "string" ? new Date(scheduledFor) : scheduledFor;
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    weekday: "long",
    hour12: false,
  });
  const parts = formatter.formatToParts(scheduledDate);
  const postingHour = parts.find((p) => p.type === "hour")?.value || "00";
  const dayOfWeek =
    parts.find((p) => p.type === "weekday")?.value?.toLowerCase() || "monday";

  return {
    caption_length: captionLength,
    caption_length_bucket: captionLengthBucket,
    caption_tone: captionTone,
    hook_pattern: hookPattern,
    has_question: hasQuestion,
    has_cta: hasCta,
    hashtag_count: hashtagCount,
    posting_hour: postingHour,
    day_of_week: dayOfWeek,
  };
}

/**
 * Determine caption length bucket based on character count.
 */
function getCaptionLengthBucket(length: number): CaptionLengthBucket {
  if (length < 80) return "short";
  if (length < 200) return "medium";
  if (length < 500) return "long";
  return "very_long";
}

/**
 * Heuristic analysis of caption tone based on keywords and patterns.
 */
function analyzeCaptionTone(caption: string): string {
  const lower = caption.toLowerCase();

  const warmReflectiveKeywords = [
    "remember", "warm", "heart", "love", "hold", "gentle", "soft",
    "quiet", "still", "beside", "breathe", "peaceful",
  ];

  const gentleAuthorityKeywords = [
    "expect", "normal", "okay", "grief", "loss", "know", "understand",
    "can", "will help", "try",
  ];

  const personalStoryKeywords = [
    "frank", "i remember", "when", "she", "he", "my dog", "together",
    "morning", "evening", "leash",
  ];

  const practicalTipKeywords = [
    "try", "consider", "write", "create", "practice", "keep", "make",
    "start", "ask", "talk",
  ];

  const warmScore = warmReflectiveKeywords.filter((kw) => lower.includes(kw)).length;
  const gentleScore = gentleAuthorityKeywords.filter((kw) => lower.includes(kw)).length;
  const personalScore = personalStoryKeywords.filter((kw) => lower.includes(kw)).length;
  const practicalScore = practicalTipKeywords.filter((kw) => lower.includes(kw)).length;

  const scores = [
    { tone: "warm_reflective", score: warmScore },
    { tone: "gentle_authority", score: gentleScore },
    { tone: "personal_story", score: personalScore },
    { tone: "practical_tip", score: practicalScore },
  ];

  const best = scores.reduce((max, current) =>
    current.score > max.score ? current : max
  );

  return best.score > 0 ? best.tone : "warm_reflective";
}

/**
 * Analyze the opening sentence to identify hook pattern.
 */
function analyzeHookPattern(caption: string): HookPattern {
  const firstSentenceMatch = caption.match(/^[^.!?\n]+[.!?]/);
  const firstSentence = firstSentenceMatch ? firstSentenceMatch[0].toLowerCase() : caption.toLowerCase();

  // Story: past tense verb patterns or action descriptions
  if (
    /^(the|a |when |as |there was|remember|was|sat|lay|slept|walked)/i.test(
      firstSentence
    )
  ) {
    return "story";
  }

  // Question: ends with ?
  if (firstSentence.includes("?")) {
    return "question";
  }

  // List: numbered or starts with bullet points
  if (/^(1\.|•|-)/.test(caption)) {
    return "list";
  }

  // Stat: contains number + unit
  if (/\d+\s*(%|hours?|days?|weeks?|months?|years?|points?|people|times?)/.test(
    firstSentence
  )) {
    return "stat";
  }

  // Confession: starts with "I" + emotion words
  if (
    /^i\s+(feel|felt|know|hate|love|miss|understand|cry|remember|still)/i.test(
      firstSentence
    )
  ) {
    return "confession";
  }

  // Default to story
  return "story";
}

/**
 * Detect call-to-action patterns.
 */
function analyzeCta(caption: string): boolean {
  const lower = caption.toLowerCase();
  const ctaPatterns = [
    "link in bio",
    "comment below",
    "share this",
    "save this",
    "dm me",
    "send me",
    "tell us",
    "let us know",
    "tag a",
    "tag someone",
  ];

  return ctaPatterns.some((pattern) => lower.includes(pattern));
}
