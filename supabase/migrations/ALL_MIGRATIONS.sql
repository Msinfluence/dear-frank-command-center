-- Dear Frank Command Center — Combined Migrations
-- Run this in Supabase SQL Editor (Project → SQL Editor → New query)


-- ============================================================
-- 001_initial_schema.sql
-- ============================================================
-- Dear Frank Command Center — Initial schema
-- Migration 001: Content Engine + Learn/Adapt core tables

-- =========================================================================
-- ENUMS
-- =========================================================================

create type post_status as enum (
  'draft', 'scheduled', 'posting', 'posted', 'failed', 'skipped', 'paused'
);

create type content_type as enum (
  'frank_photo', 'carousel', 'memory', 'quote', 'mockup'
);

create type experiment_status as enum (
  'running', 'concluded', 'aborted'
);

-- =========================================================================
-- CONTENT ENGINE TABLES
-- =========================================================================

-- Pillars: long-term content themes with target weekly mix
create table pillars (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  target_weekly_pct numeric(5,2) not null check (target_weekly_pct between 0 and 100),
  tone_notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Frank photo library
create table frank_photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  public_url text,
  tags text[] not null default array[]::text[],
  caption_hint text,
  uploaded_at timestamptz not null default now(),
  used_count int not null default 0,
  last_used_at timestamptz,
  is_available boolean not null default true
);
create index frank_photos_available_idx on frank_photos(is_available, last_used_at nulls first);

-- Visual templates (carousels, quote cards, mockups)
create table templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  content_type content_type not null,
  html text not null,
  css text,
  variables jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- The main post queue
create table posts (
  id uuid primary key default gen_random_uuid(),
  status post_status not null default 'draft',
  content_type content_type not null,
  pillar_id uuid references pillars(id) on delete set null,

  -- Content
  caption text not null,
  hashtags text[] not null default array[]::text[],
  media_urls text[] not null default array[]::text[],  -- Blotato source URLs after upload
  local_assets jsonb not null default '{}'::jsonb,      -- references to rendered PNGs, source photos

  -- Scheduling
  scheduled_for timestamptz,
  posted_at timestamptz,
  timezone text not null default 'Europe/London',

  -- Blotato tracking
  blotato_post_id text,
  blotato_schedule_id text,
  ig_permalink text,
  ig_media_id text,

  -- Learn/Adapt: features extracted at generation time
  features jsonb not null default '{}'::jsonb,
  /* expected shape:
    {
      caption_length: 142,
      caption_tone: "warm_reflective",
      hook_pattern: "story" | "question" | "list" | "stat",
      has_question: true,
      has_cta: false,
      hashtag_count: 12,
      posting_hour: 19,
      day_of_week: "monday",
      image_palette: "warm" | "cool" | "mono"
    }
  */

  -- Learn/Adapt: performance scoring (filled in after 48h)
  metrics jsonb,
  /* { reach, impressions, likes, saves, comments, shares, profile_visits, link_clicks } */
  performance_score numeric(6,4),
  metrics_pulled_at timestamptz,

  -- Experiment link
  experiment_id uuid,
  experiment_variant text,

  -- Generation provenance
  generation_log_id uuid,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint posts_scheduled_requires_time
    check (status != 'scheduled' or scheduled_for is not null)
);

create index posts_status_idx on posts(status);
create index posts_scheduled_for_idx on posts(scheduled_for) where status = 'scheduled';
create index posts_pillar_idx on posts(pillar_id);
create index posts_content_type_idx on posts(content_type);
create index posts_performance_idx on posts(performance_score desc nulls last) where status = 'posted';

-- =========================================================================
-- LEARN/ADAPT TABLES
-- =========================================================================

-- Bandit arm state: one row per feature-value combination being tracked
create table bandit_arms (
  id uuid primary key default gen_random_uuid(),
  feature_name text not null,    -- e.g. "hook_pattern", "posting_hour", "caption_tone"
  feature_value text not null,   -- e.g. "story", "19", "warm_reflective"
  context jsonb not null default '{}'::jsonb,  -- optional context (e.g. pillar)

  -- Thompson sampling beta distribution priors
  alpha numeric not null default 1.0,  -- successes + 1
  beta numeric not null default 1.0,   -- failures + 1

  -- Bookkeeping
  pulls int not null default 0,
  total_reward numeric not null default 0,
  last_pulled_at timestamptz,
  updated_at timestamptz not null default now(),

  unique (feature_name, feature_value)
);
create index bandit_arms_feature_idx on bandit_arms(feature_name);

-- A/B experiments: structured tests comparing variants
create table experiments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  hypothesis text not null,
  feature_under_test text not null,  -- e.g. "hook_pattern"
  variants text[] not null,           -- e.g. ['story', 'list']
  pillar_id uuid references pillars(id),
  status experiment_status not null default 'running',

  posts_per_variant int not null default 3,
  min_posts_to_conclude int not null default 6,

  result jsonb,  -- { winner, confidence, effect_size, p_value }

  started_at timestamptz not null default now(),
  concluded_at timestamptz
);

-- Generation provenance log (for debugging + auditing AI outputs)
create table generation_log (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade,
  model text not null,
  system_prompt text,
  user_prompt text,
  response jsonb,
  tokens_in int,
  tokens_out int,
  cost_usd numeric(10,6),
  bandit_selections jsonb,  -- which arms were sampled
  created_at timestamptz not null default now()
);
create index generation_log_post_idx on generation_log(post_id);

-- =========================================================================
-- FUNCTIONS: atomic bandit updates
-- =========================================================================

create or replace function update_bandit_arm(
  p_feature_name text,
  p_feature_value text,
  p_reward numeric
) returns void as $$
begin
  update bandit_arms
    set alpha = alpha + p_reward,
        beta = beta + (1 - p_reward),
        pulls = pulls + 1,
        total_reward = total_reward + p_reward,
        last_pulled_at = now()
    where feature_name = p_feature_name
      and feature_value = p_feature_value;
end $$ language plpgsql;

-- =========================================================================
-- TRIGGERS
-- =========================================================================

create or replace function touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end $$ language plpgsql;

create trigger posts_touch_updated_at
  before update on posts
  for each row execute function touch_updated_at();

create trigger bandit_arms_touch_updated_at
  before update on bandit_arms
  for each row execute function touch_updated_at();

-- =========================================================================
-- SEED: Dear Frank content pillars
-- =========================================================================

insert into pillars (name, slug, description, target_weekly_pct, tone_notes) values
  ('Frank''s Life',        'frank_life',       'Day-in-the-life of Frank the golden — warmth, love, the ordinary moments worth holding onto', 30, 'Personal, unguarded, present-tense'),
  ('Grief Education',      'grief_education',  'Practical wisdom on pet loss: what to expect, what helps, what doesn''t', 25, 'Gentle authority, no pity, trauma-informed'),
  ('Memory Stories',       'memory_stories',   'User-shared memories of the dogs they''ve lost (with consent)', 20, 'Reverent, platform their voice not ours'),
  ('Community',            'community',        'Highlighting the Dear Frank community, Q&A, shared experience', 15, 'Inclusive, conversational'),
  ('Product',              'product',          'Dear Frank app features, mockups, releases', 10, 'Quiet confidence, never salesy')
on conflict (slug) do nothing;

-- =========================================================================
-- SEED: Default bandit arms for feature exploration
-- =========================================================================

insert into bandit_arms (feature_name, feature_value) values
  -- hook_pattern
  ('hook_pattern', 'story'),
  ('hook_pattern', 'question'),
  ('hook_pattern', 'list'),
  ('hook_pattern', 'stat'),
  ('hook_pattern', 'confession'),
  -- caption_length_bucket
  ('caption_length_bucket', 'short'),     -- <80 chars
  ('caption_length_bucket', 'medium'),    -- 80-200
  ('caption_length_bucket', 'long'),      -- 200-500
  ('caption_length_bucket', 'very_long'), -- 500+
  -- posting_hour (UK time, key windows)
  ('posting_hour', '08'),
  ('posting_hour', '12'),
  ('posting_hour', '17'),
  ('posting_hour', '19'),
  ('posting_hour', '21'),
  -- day_of_week
  ('day_of_week', 'monday'),
  ('day_of_week', 'tuesday'),
  ('day_of_week', 'wednesday'),
  ('day_of_week', 'thursday'),
  ('day_of_week', 'friday'),
  ('day_of_week', 'saturday'),
  ('day_of_week', 'sunday')
on conflict (feature_name, feature_value) do nothing;

-- ============================================================
-- 002_storage_buckets.sql
-- ============================================================
-- Dear Frank Command Center — Storage Buckets
-- Migration 002: Create public storage buckets for post assets and Frank photos

-- =========================================================================
-- CREATE BUCKETS
-- =========================================================================

-- post-assets: rendered carousel slides, quote cards, mockups (temporary)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'post-assets',
    'post-assets',
    true,
    10485760,  -- 10 MB
    array['image/png', 'image/jpeg', 'image/webp']
  )
on conflict (id) do nothing;

-- frank-photos: user-uploaded photos of Frank (permanent library)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'frank-photos',
    'frank-photos',
    true,
    10485760,  -- 10 MB
    array['image/png', 'image/jpeg', 'image/webp']
  )
on conflict (id) do nothing;

-- =========================================================================
-- STORAGE POLICIES
-- =========================================================================

-- Allow public read access to post-assets
create policy "post-assets-public-read" on storage.objects
  for select
  using (bucket_id = 'post-assets');

-- Allow public read access to frank-photos
create policy "frank-photos-public-read" on storage.objects
  for select
  using (bucket_id = 'frank-photos');

-- Service role: full access to post-assets (via authenticated Supabase client)
-- Supabase automatically grants service role full access, so no explicit policy needed

-- Service role: full access to frank-photos
-- Supabase automatically grants service role full access, so no explicit policy needed

-- ============================================================
-- 003_web_analytics.sql
-- ============================================================
-- Dear Frank Command Center — Web Analytics tables
-- Migration 003: First-party lightweight analytics for traffic, UTM attribution, and referrer tracking

-- =========================================================================
-- WEB ANALYTICS TABLES
-- =========================================================================

-- Main analytics events table: lightweight tracking of page views, clicks, conversions
create table web_analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  path text not null,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  session_id text not null,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes for common query patterns
create index web_analytics_events_created_at_idx on web_analytics_events(created_at desc);
create index web_analytics_events_path_idx on web_analytics_events(path);
create index web_analytics_events_utm_idx on web_analytics_events(utm_source, utm_medium, utm_campaign);
create index web_analytics_events_session_idx on web_analytics_events(session_id);

-- Materialized view for daily page view rollups
create materialized view page_views_daily as
  select
    date_trunc('day', created_at)::date as date,
    path,
    count(*) as views,
    count(distinct session_id) as unique_sessions
  from web_analytics_events
  where event_name = 'page_view'
  group by date_trunc('day', created_at), path
  order by date desc, views desc;

create index page_views_daily_date_idx on page_views_daily(date desc);
create index page_views_daily_path_idx on page_views_daily(path);

-- ============================================================
-- 004_sales.sql
-- ============================================================
-- Phase 4: Sales tracking with Stripe integration
-- Products, Orders, and Order Items tables

-- Products table: digital products and physical prints
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_product_id text UNIQUE,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  price_cents integer NOT NULL,
  currency text NOT NULL DEFAULT 'gbp',
  product_type text NOT NULL CHECK (product_type IN ('digital', 'physical', 'subscription')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Orders table: payment intent tracking
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_session_id text UNIQUE,
  stripe_payment_intent_id text,
  customer_email text NOT NULL,
  customer_name text,
  amount_total_cents integer NOT NULL,
  currency text NOT NULL DEFAULT 'gbp',
  status text NOT NULL CHECK (status IN ('pending', 'paid', 'refunded', 'failed')) DEFAULT 'pending',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  referrer_path text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  paid_at timestamp with time zone
);

-- Order items: line items per order
CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity integer NOT NULL DEFAULT 1,
  unit_price_cents integer NOT NULL,
  subtotal_cents integer NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Indexes for common queries
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_stripe_session_id ON orders(stripe_session_id);
CREATE INDEX idx_orders_utm ON orders(utm_source, utm_campaign);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);
CREATE INDEX idx_products_slug ON products(slug);

-- Seed placeholder products
INSERT INTO products (name, slug, description, price_cents, product_type, is_active)
VALUES
  (
    'Memorial Keepsake Box',
    'memorial-keepsake-box',
    'A beautifully designed digital guide to creating lasting memories of your beloved pet.',
    2900,
    'digital',
    true
  ),
  (
    'Grief Journey Guide (PDF)',
    'grief-journey-guide-pdf',
    'A comprehensive 30-page guide to navigating pet loss with compassion and grace.',
    900,
    'digital',
    true
  ),
  (
    'Custom Pet Portrait',
    'custom-pet-portrait',
    'A bespoke commissioned portrait of your pet, hand-illustrated and printed on premium paper.',
    4900,
    'physical',
    true
  );
