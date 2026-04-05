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
