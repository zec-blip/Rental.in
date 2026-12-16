-- 0005_game_covers.sql: cover metadata, platforms, and the public covers bucket.

alter table public.games
  add column if not exists platforms text[] not null default '{}',
  add column if not exists blur text,
  add column if not exists cover_mode text not null default 'official_art'
    check (cover_mode in ('official_art', 'typography')),
  add column if not exists focal_x numeric(4, 3) not null default 0.5,
  add column if not exists focal_y numeric(4, 3) not null default 0.5,
  add column if not exists source_url text,
  add column if not exists credit text;

-- Backfill platforms for rows created before this migration.
update public.games
set platforms = array[platform]
where platforms is null or cardinality(platforms) = 0;

alter table public.games
  drop constraint if exists games_focal_range;

alter table public.games
  add constraint games_focal_range
  check (focal_x >= 0 and focal_x <= 1 and focal_y >= 0 and focal_y <= 1);

-- Public bucket for 540x960 AVIF covers and WebP fallbacks.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'covers',
  'covers',
  true,
  81920,
  array['image/avif', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Anyone can read covers; only admins can write through an authenticated session.
-- The build script uses the service role key, which bypasses RLS.
drop policy if exists "covers public read" on storage.objects;
create policy "covers public read"
  on storage.objects
  for select
  using (bucket_id = 'covers');

drop policy if exists "covers admin write" on storage.objects;
create policy "covers admin write"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'covers' and public.is_admin())
  with check (bucket_id = 'covers' and public.is_admin());
