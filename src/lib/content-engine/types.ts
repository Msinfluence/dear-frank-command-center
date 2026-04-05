import type {
  HookPattern,
  CaptionLengthBucket,
  PostFeatures,
} from "@/lib/db/types";

/**
 * Input to the content generation pipeline.
 * Specifies which pillar, content type, and feature selections to use.
 */
export interface GenerationInput {
  pillar: string; // slug: "frank_life", "grief_education", etc.
  content_type: string;
  hook_pattern: HookPattern;
  caption_length_bucket: CaptionLengthBucket;
  posting_hour: number; // 0-23 (UK time)
  day_of_week: string; // "monday", "tuesday", etc.
  source?: {
    frank_photo_id?: string;
    frank_photo_description?: string;
    memory_text?: string;
    quote_text?: string;
    feature_announcement?: string;
  };
  performanceContext?: string;
}

/**
 * Output from the generation pipeline.
 * Ready for posting to Instagram (caption + hashtags + extracted features).
 */
export interface GenerationOutput {
  caption: string;
  hashtags: string[];
  features: PostFeatures;
  warnings: string[];
}

/**
 * Context passed through the generation pipeline.
 * Includes brand guidelines, performance insights, etc.
 */
export interface GenerationContext {
  performanceContext?: string;
  retryAttempt?: number;
}

/**
 * Internal log entry for tracking generation calls.
 * Persisted to generation_log table for auditing + cost tracking.
 */
export interface GenerationLogEntry {
  model: string;
  system_prompt: string;
  user_prompt: string;
  response: unknown;
  tokens_in: number;
  tokens_out: number;
  cost_usd: number;
  bandit_selections?: Record<string, string>;
}
