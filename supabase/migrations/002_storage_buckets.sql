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
