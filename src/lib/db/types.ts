// Dear Frank Command Center — DB types
// These match the schema in supabase/migrations/001_initial_schema.sql
// Once Supabase is set up, regenerate with `npm run db:types`.

export type PostStatus =
  | "draft" | "scheduled" | "posting" | "posted" | "failed" | "skipped" | "paused";

export type ContentType =
  | "frank_photo" | "carousel" | "memory" | "quote" | "mockup";

export type ExperimentStatus = "running" | "concluded" | "aborted";

export type HookPattern = "story" | "question" | "list" | "stat" | "confession";
export type CaptionLengthBucket = "short" | "medium" | "long" | "very_long";
export type ImagePalette = "warm" | "cool" | "mono";

export interface PostFeatures {
  caption_length: number;
  caption_length_bucket: CaptionLengthBucket;
  caption_tone: string;
  hook_pattern: HookPattern;
  has_question: boolean;
  has_cta: boolean;
  hashtag_count: number;
  posting_hour: string;   // "19"
  day_of_week: string;    // "monday"
  image_palette?: ImagePalette;
}

export interface PostMetrics {
  reach: number;
  impressions: number;
  likes: number;
  saves: number;
  comments: number;
  shares: number;
  profile_visits: number;
  link_clicks: number;
}

export interface Pillar {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  target_weekly_pct: number;
  tone_notes: string | null;
  is_active: boolean;
  created_at: string;
}

export interface FrankPhoto {
  id: string;
  storage_path: string;
  public_url: string | null;
  tags: string[];
  caption_hint: string | null;
  uploaded_at: string;
  used_count: number;
  last_used_at: string | null;
  is_available: boolean;
}

export interface Template {
  id: string;
  name: string;
  content_type: ContentType;
  html: string;
  css: string | null;
  variables: Array<{ name: string; type: string; required: boolean }>;
  is_active: boolean;
  created_at: string;
}

export interface Post {
  id: string;
  status: PostStatus;
  content_type: ContentType;
  pillar_id: string | null;
  caption: string;
  hashtags: string[];
  media_urls: string[];
  local_assets: Record<string, unknown>;
  scheduled_for: string | null;
  posted_at: string | null;
  timezone: string;
  blotato_post_id: string | null;
  blotato_schedule_id: string | null;
  ig_permalink: string | null;
  ig_media_id: string | null;
  features: PostFeatures | Record<string, never>;
  metrics: PostMetrics | null;
  performance_score: number | null;
  metrics_pulled_at: string | null;
  experiment_id: string | null;
  experiment_variant: string | null;
  generation_log_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface BanditArm {
  id: string;
  feature_name: string;
  feature_value: string;
  context: Record<string, unknown>;
  alpha: number;
  beta: number;
  pulls: number;
  total_reward: number;
  last_pulled_at: string | null;
  updated_at: string;
}

export interface Experiment {
  id: string;
  name: string;
  hypothesis: string;
  feature_under_test: string;
  variants: string[];
  pillar_id: string | null;
  status: ExperimentStatus;
  posts_per_variant: number;
  min_posts_to_conclude: number;
  result: { winner: string; confidence: number; effect_size: number; p_value: number } | null;
  started_at: string;
  concluded_at: string | null;
}

export interface GenerationLog {
  id: string;
  post_id: string | null;
  model: string;
  system_prompt: string | null;
  user_prompt: string | null;
  response: unknown;
  tokens_in: number | null;
  tokens_out: number | null;
  cost_usd: number | null;
  bandit_selections: unknown;
  created_at: string;
}

export interface WebAnalyticsEvent {
  id: string;
  event_name: string;
  path: string;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  session_id: string;
  properties: Record<string, unknown>;
  created_at: string;
}

// Phase 4: Sales tracking
export type ProductType = "digital" | "physical" | "subscription";
export type OrderStatus = "pending" | "paid" | "refunded" | "failed";

export interface Product {
  id: string;
  stripe_product_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  price_cents: number;
  currency: string;
  product_type: ProductType;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  customer_email: string;
  customer_name: string | null;
  amount_total_cents: number;
  currency: string;
  status: OrderStatus;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  referrer_path: string | null;
  created_at: string;
  paid_at: string | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price_cents: number;
  subtotal_cents: number;
  created_at: string;
}
