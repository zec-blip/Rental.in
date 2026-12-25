-- ============================================================================
-- Rental.in — ALL-IN-ONE SUPABASE SETUP (Idempotent)
-- Paste seluruh isi file ini ke Supabase Dashboard -> SQL Editor -> klik Run.
-- Aman dijalankan di database baru maupun database yang sudah menjalankan sebagian migrasi.
-- ============================================================================


-- [1/6] Core Schema (0001_schema.sql)
-- 0001_schema.sql: Rental.in (Meja Kosong) Core Schema
create extension if not exists btree_gist;
create extension if not exists pgcrypto;

do $$ begin
  create type station_type as enum ('reguler','vip','board');
exception when duplicate_object then null; end $$;

do $$ begin
  create type booking_status as enum ('pending','confirmed','checked_in','done','cancelled','no_show');
exception when duplicate_object then null; end $$;

do $$ begin
  create type lobby_status as enum ('open','locked','expired','cancelled');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default 'Pemain Baru',
  avatar text not null default 'kosi-1',
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.stations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type station_type not null,
  console text,
  capacity int not null default 4,
  price_per_hour int not null,
  grid_x int not null,
  grid_y int not null,
  grid_w int not null default 2,
  grid_h int not null default 2,
  photo_url text,
  is_active boolean not null default true
);

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  platform text not null check (platform in ('PS4','PS5','BOARD')),
  genre text[] not null default '{}',
  players_min int not null default 1,
  players_max int not null default 4,
  duration_min int,
  age_rating text,
  cover_url text not null,
  gallery text[] not null default '{}',
  blurb text,
  accent text not null default '#FF5A3C'
);

create table if not exists public.station_games (
  station_id uuid references public.stations on delete cascade,
  game_id uuid references public.games on delete cascade,
  primary key (station_id, game_id)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  station_id uuid not null references public.stations,
  user_id uuid not null references public.profiles,
  lobby_id uuid,
  game_id uuid references public.games,
  during tstzrange not null,
  status booking_status not null default 'confirmed',
  party_size int not null default 1,
  created_at timestamptz not null default now(),
  constraint no_overlap exclude using gist
    (station_id with =, during with &&)
    where (status in ('confirmed','checked_in'))
);
create index if not exists idx_bookings_station_during on public.bookings using gist (station_id, during);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations,
  booking_id uuid references public.bookings,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  closed_at timestamptz
);
create unique index if not exists one_open_session on public.sessions (station_id) where closed_at is null;

create table if not exists public.holds (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations,
  user_id uuid not null references public.profiles,
  expires_at timestamptz not null,
  claimed boolean not null default false
);

create table if not exists public.queue_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles,
  station_type station_type,
  game_id uuid references public.games,
  party_size int not null default 1,
  status text not null default 'waiting' check (status in ('waiting','called','claimed','skipped','left')),
  created_at timestamptz not null default now()
);
create index if not exists idx_queue_status_created on public.queue_entries (status, created_at);

create table if not exists public.lobbies (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  host_id uuid not null references public.profiles,
  game_id uuid references public.games,
  wanted_start timestamptz not null,
  duration_h int not null default 2,
  quorum int not null default 2 check (quorum between 2 and 8),
  status lobby_status not null default 'open',
  booking_id uuid references public.bookings,
  expires_at timestamptz not null default now() + interval '2 hours',
  created_at timestamptz not null default now()
);

create table if not exists public.lobby_members (
  lobby_id uuid references public.lobbies on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  nickname text not null,
  avatar text not null default 'kosi-1',
  is_ready boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (lobby_id, user_id)
);

-- Note: station_busy view is created cleanly in section [5/6] below.

-- [2/6] Row Level Security & Profile Triggers (0002_rls.sql)
-- 0002_rls.sql: Row Level Security & Profile Trigger

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'Pemain Baru'),
    'kosi-1',
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Prevent non-admin from elevating role
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Role cannot be changed by user';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_role on public.profiles;
create trigger trg_protect_profile_role
  before update on public.profiles
  for each row execute procedure public.protect_profile_role();

alter table public.profiles enable row level security;
alter table public.stations enable row level security;
alter table public.games enable row level security;
alter table public.station_games enable row level security;
alter table public.bookings enable row level security;
alter table public.sessions enable row level security;
alter table public.holds enable row level security;
alter table public.queue_entries enable row level security;
alter table public.lobbies enable row level security;
alter table public.lobby_members enable row level security;

-- Catalog & live venue status (public read)
drop policy if exists "Public read stations" on public.stations;
create policy "Public read stations" on public.stations for select using (true);
drop policy if exists "Admin write stations" on public.stations;
create policy "Admin write stations" on public.stations for all using (public.is_admin());

drop policy if exists "Public read games" on public.games;
create policy "Public read games" on public.games for select using (true);
drop policy if exists "Admin write games" on public.games;
create policy "Admin write games" on public.games for all using (public.is_admin());

drop policy if exists "Public read station_games" on public.station_games;
create policy "Public read station_games" on public.station_games for select using (true);
drop policy if exists "Admin write station_games" on public.station_games;
create policy "Admin write station_games" on public.station_games for all using (public.is_admin());

drop policy if exists "Public read sessions" on public.sessions;
create policy "Public read sessions" on public.sessions for select using (true);
drop policy if exists "Admin write sessions" on public.sessions;
create policy "Admin write sessions" on public.sessions for all using (public.is_admin());

drop policy if exists "Public read holds" on public.holds;
create policy "Public read holds" on public.holds for select using (true);
drop policy if exists "Admin write holds" on public.holds;
create policy "Admin write holds" on public.holds for all using (public.is_admin());

-- Profiles
drop policy if exists "Public read profile display" on public.profiles;
create policy "Public read profile display" on public.profiles for select using (true);
drop policy if exists "Self update profile" on public.profiles;
create policy "Self update profile" on public.profiles for update using (auth.uid() = id);

-- Bookings
drop policy if exists "Own or lobby or admin read bookings" on public.bookings;
create policy "Own or lobby or admin read bookings" on public.bookings for select
  using (
    auth.uid() = user_id
    or public.is_admin()
    or exists (
      select 1 from public.lobby_members lm
      where lm.lobby_id = bookings.lobby_id and lm.user_id = auth.uid()
    )
  );

-- Queue
drop policy if exists "Own or admin read queue" on public.queue_entries;
create policy "Own or admin read queue" on public.queue_entries for select
  using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Own insert queue" on public.queue_entries;
create policy "Own insert queue" on public.queue_entries for insert
  with check (auth.uid() = user_id);

-- Lobbies
drop policy if exists "Member or host read lobbies" on public.lobbies;
create policy "Member or host read lobbies" on public.lobbies for select
  using (
    auth.uid() = host_id
    or public.is_admin()
    or exists (
      select 1 from public.lobby_members lm
      where lm.lobby_id = lobbies.id and lm.user_id = auth.uid()
    )
  );
drop policy if exists "Authenticated insert lobbies" on public.lobbies;
create policy "Authenticated insert lobbies" on public.lobbies for insert
  with check (auth.uid() = host_id);

-- Lobby members
drop policy if exists "Lobby members read" on public.lobby_members;
create policy "Lobby members read" on public.lobby_members for select
  using (
    exists (
      select 1 from public.lobby_members lm
      where lm.lobby_id = lobby_members.lobby_id and lm.user_id = auth.uid()
    )
    or public.is_admin()
  );
drop policy if exists "Self update lobby member" on public.lobby_members;
create policy "Self update lobby member" on public.lobby_members for update
  using (auth.uid() = user_id);

-- [3/6] Core RPC Functions (0003_rpc.sql)
-- 0003_rpc.sql: Atomic Postgres RPC Functions

create or replace function public.server_time()
returns timestamptz
language sql
stable
as $$
  select now();
$$;

create or replace function public.gen_short_code(len int default 6)
returns text
language plpgsql
as $$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  result text := '';
  i int;
begin
  for i in 1..len loop
    result := result || substr(alphabet, floor(random() * length(alphabet) + 1)::int, 1);
  end loop;
  return result;
end;
$$;

create or replace function public.create_booking(
  p_station_id uuid,
  p_start timestamptz,
  p_hours int,
  p_game_id uuid default null,
  p_party int default 1
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_row public.bookings;
begin
  if v_uid is null then
    raise exception 'Harus login atau masuk sebagai tamu dulu ya.';
  end if;

  if not exists (select 1 from public.stations where id = p_station_id and is_active = true) then
    raise exception 'Meja sedang dalam perawatan.';
  end if;

  v_code := public.gen_short_code(6);

  insert into public.bookings (code, station_id, user_id, game_id, during, status, party_size)
  values (
    v_code,
    p_station_id,
    v_uid,
    p_game_id,
    tstzrange(p_start, p_start + make_interval(hours => p_hours), '[)'),
    'confirmed',
    greatest(1, p_party)
  )
  returning * into v_row;

  return v_row;
exception
  when exclusion_violation then
    raise exception 'Yah, baru saja diambil orang di jam tersebut.';
end;
$$;

create or replace function public.create_lobby(
  p_game_id uuid,
  p_wanted_start timestamptz,
  p_duration_h int,
  p_quorum int,
  p_nickname text,
  p_avatar text default 'kosi-1'
)
returns public.lobbies
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_lobby public.lobbies;
begin
  if v_uid is null then
    raise exception 'Masuk sebagai tamu atau akun dulu ya.';
  end if;

  loop
    v_code := public.gen_short_code(6);
    exit when not exists (select 1 from public.lobbies where code = v_code);
  end loop;

  insert into public.lobbies (code, host_id, game_id, wanted_start, duration_h, quorum)
  values (v_code, v_uid, p_game_id, p_wanted_start, greatest(1, p_duration_h), least(8, greatest(2, p_quorum)))
  returning * into v_lobby;

  insert into public.lobby_members (lobby_id, user_id, nickname, avatar, is_ready)
  values (v_lobby.id, v_uid, left(coalesce(nullif(trim(p_nickname), ''), 'Host'), 16), p_avatar, true);

  return v_lobby;
end;
$$;

create or replace function public.join_lobby(
  p_code text,
  p_nickname text,
  p_avatar text default 'kosi-2'
)
returns public.lobbies
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_lobby public.lobbies;
  v_count int;
begin
  if v_uid is null then
    raise exception 'Masuk sebagai tamu dulu ya.';
  end if;

  select * into v_lobby from public.lobbies where code = upper(trim(p_code));
  if not found then
    raise exception 'Kode lobi tidak ditemukan.';
  end if;

  if v_lobby.status <> 'open' or v_lobby.expires_at < now() then
    raise exception 'Lobi ini sudah bubar atau terkunci.';
  end if;

  select count(*) into v_count from public.lobby_members where lobby_id = v_lobby.id;
  if v_count >= 8 and not exists (
    select 1 from public.lobby_members where lobby_id = v_lobby.id and user_id = v_uid
  ) then
    raise exception 'Yah, lobi sudah penuh maksimal 8 pemain.';
  end if;

  insert into public.lobby_members (lobby_id, user_id, nickname, avatar, is_ready)
  values (v_lobby.id, v_uid, left(coalesce(nullif(trim(p_nickname), ''), 'Pemain'), 16), p_avatar, false)
  on conflict (lobby_id, user_id) do update
    set nickname = excluded.nickname,
        avatar = excluded.avatar;

  return v_lobby;
end;
$$;

create or replace function public.lock_lobby(p_lobby_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_lobby public.lobbies;
  v_ready_count int;
  v_station public.stations;
  v_range tstzrange;
  v_booking public.bookings;
begin
  select * into v_lobby from public.lobbies where id = p_lobby_id for update;
  if not found or v_lobby.host_id <> v_uid then
    raise exception 'Hanya host yang bisa mengunci meja.';
  end if;

  if v_lobby.status <> 'open' then
    raise exception 'Lobi sudah tidak aktif.';
  end if;

  select count(*) into v_ready_count
  from public.lobby_members
  where lobby_id = v_lobby.id and is_ready = true;

  if v_ready_count < v_lobby.quorum then
    raise exception 'Kuorum siap belum terpenuhi.';
  end if;

  v_range := tstzrange(v_lobby.wanted_start, v_lobby.wanted_start + make_interval(hours => v_lobby.duration_h), '[)');

  select s.* into v_station
  from public.stations s
  where s.is_active = true
    and s.capacity >= v_ready_count
    and not exists (
      select 1 from public.bookings b
      where b.station_id = s.id
        and b.status in ('confirmed', 'checked_in')
        and b.during && v_range
    )
  order by s.price_per_hour asc
  limit 1
  for update skip locked;

  if not found then
    raise exception 'Belum ada meja kosong untuk jam tersebut, coba geser jamnya ya.';
  end if;

  insert into public.bookings (code, station_id, user_id, lobby_id, game_id, during, status, party_size)
  values (public.gen_short_code(6), v_station.id, v_uid, v_lobby.id, v_lobby.game_id, v_range, 'confirmed', v_ready_count)
  returning * into v_booking;

  update public.lobbies
  set status = 'locked', booking_id = v_booking.id
  where id = v_lobby.id;

  return v_booking;
end;
$$;

create or replace function public.start_session(p_station_id uuid, p_minutes int)
returns public.sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.sessions;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.';
  end if;

  update public.sessions set closed_at = now()
  where station_id = p_station_id and closed_at is null;

  insert into public.sessions (station_id, started_at, ends_at)
  values (p_station_id, now(), now() + make_interval(mins => p_minutes))
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.extend_session(p_station_id uuid, p_minutes int)
returns public.sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.sessions;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.';
  end if;

  update public.sessions
  set ends_at = ends_at + make_interval(mins => p_minutes)
  where station_id = p_station_id and closed_at is null
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.promote_queue(p_station_id uuid)
returns public.holds
language plpgsql
security definer
set search_path = public
as $$
declare
  v_station public.stations;
  v_entry public.queue_entries;
  v_hold public.holds;
begin
  select * into v_station from public.stations where id = p_station_id;
  if not found then return null; end if;

  select * into v_entry
  from public.queue_entries
  where status = 'waiting'
    and (station_type is null or station_type = v_station.type)
  order by created_at asc
  limit 1
  for update skip locked;

  if not found then return null; end if;

  update public.queue_entries set status = 'called' where id = v_entry.id;

  insert into public.holds (station_id, user_id, expires_at)
  values (p_station_id, v_entry.user_id, now() + interval '5 minutes')
  returning * into v_hold;

  return v_hold;
end;
$$;

create or replace function public.close_session(p_station_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.';
  end if;

  update public.sessions
  set closed_at = now()
  where station_id = p_station_id and closed_at is null;

  perform public.promote_queue(p_station_id);
end;
$$;

-- [4/6] Game Covers Metadata & Storage Bucket (0005_game_covers.sql)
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

-- [5/6] Backend Sync, Payments, RLS Fix & Realtime (0006_backend_sync.sql)
-- 0006_backend_sync.sql: Full schema alignment, RLS recursion fix, payment columns, RPCs, and Realtime

-- 1. Stations alignment (floor & stable slug matching frontend seed)
alter table public.stations
  add column if not exists slug text,
  add column if not exists floor int not null default 1 check (floor in (1, 2));

do $$ begin
  alter table public.stations add constraint stations_slug_key unique (slug);
exception when duplicate_object then null; end $$;

-- 2. Games alignment (metadata used by GameCard & catalog)
alter table public.games
  add column if not exists released_at text,
  add column if not exists is_new boolean not null default false,
  add column if not exists local_coop boolean not null default false;

-- 3. Bookings alignment (10-min checkout hold + payment tracking)
alter table public.bookings
  add column if not exists expires_at timestamptz,
  add column if not exists amount_idr int not null default 0,
  add column if not exists payment_method text,
  add column if not exists payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid','pending','paid','expired','failed','refunded')),
  add column if not exists order_id text,
  add column if not exists payment_provider text,
  add column if not exists payment_payload jsonb,
  add column if not exists paid_at timestamptz;

do $$ begin
  alter table public.bookings add constraint bookings_order_id_key unique (order_id);
exception when duplicate_object then null; end $$;

-- Expand overlap exclusion to block concurrent slots while a pending 10-min checkout is active
alter table public.bookings drop constraint if exists no_overlap;
alter table public.bookings
  add constraint no_overlap exclude using gist
    (station_id with =, during with &&)
    where (status in ('pending','confirmed','checked_in'));

create index if not exists idx_bookings_pending_expires
  on public.bookings (expires_at)
  where status = 'pending';

create index if not exists idx_bookings_user_created
  on public.bookings (user_id, created_at desc);

-- 4. Payment transactions log for webhook idempotency & audit
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings on delete cascade,
  order_id text not null,
  provider text not null default 'sandbox',
  method text not null,
  amount_idr int not null,
  status text not null default 'pending'
    check (status in ('pending','paid','expired','failed','refunded')),
  external_id text,
  raw_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payment_tx_booking on public.payment_transactions (booking_id);
create index if not exists idx_payment_tx_order on public.payment_transactions (order_id);

alter table public.payment_transactions enable row level security;

drop policy if exists "Own or admin read payment_transactions" on public.payment_transactions;
create policy "Own or admin read payment_transactions" on public.payment_transactions
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.bookings b
      where b.id = payment_transactions.booking_id and b.user_id = auth.uid()
    )
  );

-- 5. Safe public availability view (never leaks user_id/code)
drop view if exists public.station_busy;
create or replace view public.station_busy with (security_invoker = false) as
  select id, station_id, during, status
  from public.bookings
  where status in ('confirmed','checked_in')
     or (status = 'pending' and (expires_at is null or expires_at > now()));

grant select on public.station_busy to anon, authenticated;

-- 6. Fix profile creation trigger to handle Google & Email metadata cleanly
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'nickname'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Pemain Baru'
  );
  insert into public.profiles (id, display_name, avatar, role)
  values (new.id, left(v_name, 32), 'kosi-1', 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 7. Fix RLS infinite recursion on lobby_members & support lobby preview by code
create or replace function public.is_lobby_member(p_lobby_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.lobby_members
    where lobby_id = p_lobby_id and user_id = p_user_id
  );
$$;

drop policy if exists "Member or host read lobbies" on public.lobbies;
drop policy if exists "Public read open or own lobbies" on public.lobbies;
create policy "Public read open or own lobbies" on public.lobbies for select
  using (
    status = 'open'
    or auth.uid() = host_id
    or public.is_admin()
    or public.is_lobby_member(id, auth.uid())
  );

drop policy if exists "Lobby members read" on public.lobby_members;
create policy "Lobby members read" on public.lobby_members for select
  using (
    public.is_admin()
    or user_id = auth.uid()
    or public.is_lobby_member(lobby_id, auth.uid())
    or exists (
      select 1 from public.lobbies l
      where l.id = lobby_members.lobby_id and l.status = 'open'
    )
  );

drop policy if exists "Own update queue" on public.queue_entries;
create policy "Own update queue" on public.queue_entries for update
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Own update pending bookings" on public.bookings;
create policy "Own update pending bookings" on public.bookings for update
  using (
    (auth.uid() = user_id and status = 'pending')
    or public.is_admin()
  );

-- 8. Expire stale pending bookings, lobbies, holds, and ended sessions
create or replace function public.expire_stale_records()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expired_bookings int := 0;
  v_expired_lobbies int := 0;
  v_expired_holds int := 0;
  v_closed_sessions int := 0;
  v_sid uuid;
begin
  update public.bookings
  set status = 'cancelled',
      payment_status = case when payment_status in ('unpaid','pending') then 'expired' else payment_status end
  where status = 'pending'
    and expires_at is not null
    and expires_at <= now();
  get diagnostics v_expired_bookings = row_count;

  update public.lobbies
  set status = 'expired'
  where status = 'open'
    and expires_at <= now();
  get diagnostics v_expired_lobbies = row_count;

  with expired_h as (
    delete from public.holds
    where claimed = false and expires_at <= now()
    returning user_id
  )
  update public.queue_entries q
  set status = 'skipped'
  from expired_h eh
  where q.user_id = eh.user_id
    and q.status = 'called';
  get diagnostics v_expired_holds = row_count;

  for v_sid in
    select station_id from public.sessions
    where closed_at is null and ends_at <= now()
  loop
    update public.sessions
    set closed_at = now()
    where station_id = v_sid and closed_at is null;
    v_closed_sessions := v_closed_sessions + 1;
    perform public.promote_queue(v_sid);
  end loop;

  return jsonb_build_object(
    'expired_bookings', v_expired_bookings,
    'expired_lobbies', v_expired_lobbies,
    'expired_holds', v_expired_holds,
    'closed_sessions', v_closed_sessions
  );
end;
$$;

-- 9. Updated RPCs matching exact frontend behavior
create or replace function public.create_booking_v2(
  p_station_id uuid,
  p_start timestamptz,
  p_end timestamptz,
  p_game_id uuid default null,
  p_party int default 1,
  p_initial_status booking_status default 'pending'
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_station public.stations;
  v_code text;
  v_order_id text;
  v_minutes numeric;
  v_amount int;
  v_row public.bookings;
begin
  if v_uid is null then
    raise exception 'Harus login dulu ya untuk mengunci meja.';
  end if;

  if p_end <= p_start then
    raise exception 'Jam selesai harus lebih besar dari jam mulai.';
  end if;

  v_minutes := extract(epoch from (p_end - p_start)) / 60.0;
  if v_minutes < 15 then
    raise exception 'Minimal durasi bermain adalah 15 menit.';
  end if;

  -- Free expired pending checkouts immediately before checking conflicts
  update public.bookings
  set status = 'cancelled',
      payment_status = case when payment_status in ('unpaid','pending') then 'expired' else payment_status end
  where station_id = p_station_id
    and status = 'pending'
    and expires_at is not null
    and expires_at <= now();

  select * into v_station from public.stations where id = p_station_id;
  if not found or v_station.is_active = false then
    raise exception 'Meja sedang dalam perawatan.';
  end if;

  loop
    v_code := public.gen_short_code(6);
    exit when not exists (select 1 from public.bookings where code = v_code);
  end loop;

  v_amount := greatest(0, round((v_station.price_per_hour::numeric / 60.0) * v_minutes)::int);
  v_order_id := 'ORD-' || v_code || '-' || to_char(p_start at time zone 'Asia/Jakarta', 'HH24MI');

  insert into public.bookings (
    code,
    station_id,
    user_id,
    game_id,
    during,
    status,
    party_size,
    expires_at,
    amount_idr,
    payment_status,
    order_id
  )
  values (
    v_code,
    p_station_id,
    v_uid,
    p_game_id,
    tstzrange(p_start, p_end, '[)'),
    p_initial_status,
    greatest(1, p_party),
    case when p_initial_status = 'pending' then now() + interval '10 minutes' else null end,
    v_amount,
    case when p_initial_status = 'confirmed' then 'paid' else 'unpaid' end,
    v_order_id
  )
  returning * into v_row;

  return v_row;
exception
  when exclusion_violation then
    raise exception 'Yah, baru saja diambil orang di jam tersebut.';
end;
$$;

create or replace function public.toggle_lobby_ready(p_lobby_code text)
returns public.lobby_members
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_lobby public.lobbies;
  v_member public.lobby_members;
begin
  if v_uid is null then
    raise exception 'Harus masuk akun dulu ya.';
  end if;

  select * into v_lobby from public.lobbies where code = upper(trim(p_lobby_code));
  if not found or v_lobby.status <> 'open' then
    raise exception 'Lobi tidak ditemukan atau sudah terkunci.';
  end if;

  update public.lobby_members
  set is_ready = not is_ready
  where lobby_id = v_lobby.id and user_id = v_uid
  returning * into v_member;

  if not found then
    raise exception 'Kamu belum bergabung di lobi ini.';
  end if;

  return v_member;
end;
$$;

create or replace function public.lock_lobby(p_lobby_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_lobby public.lobbies;
  v_ready_count int;
  v_station public.stations;
  v_range tstzrange;
  v_code text;
  v_order_id text;
  v_amount int;
  v_booking public.bookings;
begin
  select * into v_lobby from public.lobbies where id = p_lobby_id for update;
  if not found or v_lobby.host_id <> v_uid then
    raise exception 'Hanya host yang bisa mengunci meja.';
  end if;

  if v_lobby.status <> 'open' then
    raise exception 'Lobi sudah tidak aktif.';
  end if;

  select count(*) into v_ready_count
  from public.lobby_members
  where lobby_id = v_lobby.id and is_ready = true;

  if v_ready_count < v_lobby.quorum then
    raise exception 'Kuorum siap belum terpenuhi.';
  end if;

  -- Expire stale pending bookings first
  update public.bookings
  set status = 'cancelled',
      payment_status = case when payment_status in ('unpaid','pending') then 'expired' else payment_status end
  where status = 'pending' and expires_at is not null and expires_at <= now();

  v_range := tstzrange(v_lobby.wanted_start, v_lobby.wanted_start + make_interval(hours => v_lobby.duration_h), '[)');

  -- Prefer station matching the chosen game & capacity
  select s.* into v_station
  from public.stations s
  where s.is_active = true
    and s.capacity >= v_ready_count
    and (
      v_lobby.game_id is null
      or exists (
        select 1 from public.station_games sg
        where sg.station_id = s.id and sg.game_id = v_lobby.game_id
      )
    )
    and not exists (
      select 1 from public.bookings b
      where b.station_id = s.id
        and b.status in ('pending', 'confirmed', 'checked_in')
        and b.during && v_range
    )
  order by s.price_per_hour asc
  limit 1
  for update skip locked;

  -- Fallback to any active station without overlap if game mapping didn't match capacity
  if not found then
    select s.* into v_station
    from public.stations s
    where s.is_active = true
      and not exists (
        select 1 from public.bookings b
        where b.station_id = s.id
          and b.status in ('pending', 'confirmed', 'checked_in')
          and b.during && v_range
      )
    order by s.price_per_hour asc
    limit 1
    for update skip locked;
  end if;

  if not found then
    raise exception 'Belum ada meja kosong untuk jam tersebut, coba geser jamnya ya.';
  end if;

  loop
    v_code := public.gen_short_code(6);
    exit when not exists (select 1 from public.bookings where code = v_code);
  end loop;

  v_amount := greatest(0, v_station.price_per_hour * greatest(1, v_lobby.duration_h));
  v_order_id := 'ORD-' || v_code || '-' || to_char(v_lobby.wanted_start at time zone 'Asia/Jakarta', 'HH24MI');

  insert into public.bookings (
    code, station_id, user_id, lobby_id, game_id, during,
    status, party_size, expires_at, amount_idr, payment_status, order_id
  )
  values (
    v_code, v_station.id, v_uid, v_lobby.id, v_lobby.game_id, v_range,
    'pending', v_ready_count, now() + interval '10 minutes', v_amount, 'unpaid', v_order_id
  )
  returning * into v_booking;

  update public.lobbies
  set status = 'locked', booking_id = v_booking.id
  where id = v_lobby.id;

  return v_booking;
end;
$$;

create or replace function public.set_station_active(p_station_id uuid, p_is_active boolean)
returns public.stations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.stations;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.';
  end if;

  update public.stations
  set is_active = p_is_active
  where id = p_station_id
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.check_in_booking(p_code text)
returns public.sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings;
  v_minutes int;
  v_session public.sessions;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.';
  end if;

  select * into v_booking
  from public.bookings
  where code = upper(trim(p_code))
  for update;

  if not found then
    raise exception 'Kode booking tidak ditemukan.';
  end if;

  if v_booking.status <> 'confirmed' then
    raise exception 'Booking belum dibayar atau sudah check-in/selesai.';
  end if;

  update public.bookings set status = 'checked_in' where id = v_booking.id;

  v_minutes := greatest(15, round(extract(epoch from (upper(v_booking.during) - lower(v_booking.during))) / 60.0)::int);

  update public.sessions set closed_at = now()
  where station_id = v_booking.station_id and closed_at is null;

  insert into public.sessions (station_id, booking_id, started_at, ends_at)
  values (v_booking.station_id, v_booking.id, now(), now() + make_interval(mins => v_minutes))
  returning * into v_session;

  return v_session;
end;
$$;

-- 10. Enable Supabase Realtime on live venue tables
do $$ begin
  alter publication supabase_realtime add table public.stations;
exception when duplicate_object then null; when undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.sessions;
exception when duplicate_object then null; when undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.holds;
exception when duplicate_object then null; when undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then null; when undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.queue_entries;
exception when duplicate_object then null; when undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.lobbies;
exception when duplicate_object then null; when undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.lobby_members;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- Explicit Schema & Table Grants (required for newer Supabase projects with hardened defaults)
grant usage on schema public to anon, authenticated, service_role;
grant select on
  public.stations,
  public.games,
  public.station_games,
  public.sessions,
  public.holds,
  public.profiles,
  public.station_busy,
  public.lobbies,
  public.lobby_members
to anon;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on function
  public.server_time(),
  public.is_admin(),
  public.is_lobby_member(uuid, uuid)
to anon, authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;
revoke execute on function public.expire_stale_records() from anon, authenticated;

-- [6/6] Full Seed Data: 20 Stations, 66 Games, 176 Mappings (0007_seed_full.sql)
-- 0007_seed_full.sql: Sync all 20 stations, 66 games, and station_games mapping from src/data/seed.ts

-- Remove legacy 0004_seed stations without slug if unreferenced
delete from public.stations s
where s.slug is null
  and not exists (select 1 from public.bookings b where b.station_id = s.id)
  and not exists (select 1 from public.sessions se where se.station_id = s.id);

-- Remove legacy 0004_seed games superseded by current 66-game catalog if unreferenced
delete from public.games g
where g.slug in ('fc-26','ctr-nitro','nba-2k26','pes-2021','uno-stacko','monopoly-deal','werewolf','jenga-giant')
  and not exists (select 1 from public.bookings b where b.game_id = g.id)
  and not exists (select 1 from public.lobbies l where l.game_id = g.id)
  and not exists (select 1 from public.queue_entries q where q.game_id = g.id);

-- Upsert 20 stations (Lantai 1: 10 Reguler PS4 + 6 Board Game, Lantai 2: 4 VIP PS5)
insert into public.stations (slug, name, type, floor, console, capacity, price_per_hour, grid_x, grid_y, grid_w, grid_h, is_active) values
  ('st-1', 'PS4 #1', 'reguler', 1, 'PS4', 2, 8000, 2, 5, 6, 4, true),
  ('st-2', 'PS4 #2', 'reguler', 1, 'PS4', 2, 8000, 9, 5, 6, 4, true),
  ('st-3', 'PS4 #3', 'reguler', 1, 'PS4', 2, 8000, 16, 5, 6, 4, true),
  ('st-4', 'PS4 #4', 'reguler', 1, 'PS4', 2, 8000, 23, 5, 6, 4, true),
  ('st-5', 'PS4 #5', 'reguler', 1, 'PS4', 2, 8000, 30, 5, 6, 4, true),
  ('st-6', 'PS4 #6', 'reguler', 1, 'PS4', 2, 8000, 2, 11, 6, 4, true),
  ('st-7', 'PS4 #7', 'reguler', 1, 'PS4', 2, 8000, 9, 11, 6, 4, true),
  ('st-8', 'PS4 #8', 'reguler', 1, 'PS4', 2, 8000, 16, 11, 6, 4, true),
  ('st-9', 'PS4 #9', 'reguler', 1, 'PS4', 2, 8000, 23, 11, 6, 4, true),
  ('st-10', 'PS4 #10', 'reguler', 1, 'PS4', 2, 8000, 30, 11, 6, 4, true),
  ('st-11', 'Meja Board 1', 'board', 1, 'Board', 4, 15000, 2, 19, 11, 6, true),
  ('st-12', 'Meja Board 2', 'board', 1, 'Board', 6, 15000, 14, 19, 11, 6, true),
  ('st-13', 'Meja Board 3', 'board', 1, 'Board', 6, 15000, 26, 19, 11, 6, true),
  ('st-14', 'Meja Board 4', 'board', 1, 'Board', 6, 15000, 2, 26, 11, 6, true),
  ('st-19', 'Meja Board 5', 'board', 1, 'Board', 8, 18000, 14, 26, 11, 6, true),
  ('st-20', 'Meja Board 6', 'board', 1, 'Board', 8, 18000, 26, 26, 11, 6, true),
  ('st-15', 'VIP Room A', 'vip', 2, 'PS5', 6, 20000, 2, 5, 16, 9, true),
  ('st-16', 'VIP Room B', 'vip', 2, 'PS5', 6, 20000, 20, 5, 16, 9, true),
  ('st-17', 'VIP Room C', 'vip', 2, 'PS5', 6, 20000, 2, 16, 16, 9, true),
  ('st-18', 'VIP Room D', 'vip', 2, 'PS5', 8, 25000, 20, 16, 16, 9, true)
on conflict (slug) do update set
  name = excluded.name,
  type = excluded.type,
  floor = excluded.floor,
  console = excluded.console,
  capacity = excluded.capacity,
  price_per_hour = excluded.price_per_hour,
  grid_x = excluded.grid_x,
  grid_y = excluded.grid_y,
  grid_w = excluded.grid_w,
  grid_h = excluded.grid_h,
  is_active = excluded.is_active;

-- Upsert all 66 games
insert into public.games (slug, title, platform, platforms, genre, players_min, players_max, duration_min, released_at, is_new, local_coop, age_rating, cover_url, blur, cover_mode, blurb, accent) values
  ('gta-vi', 'Grand Theft Auto VI', 'PS5', ARRAY['PS5']::text[], ARRAY['Aksi','Dunia Terbuka']::text[], 1, 1, 60, 'Nov 2026', true, false, '18+', '/covers/gta-vi.avif', 'data:image/webp;base64,UklGRpABAABXRUJQVlA4IIQBAACQCACdASoYACsAPu1mrk8ppaSiKqoBMB2JbACxHxsyUswQ/rToOXMQjgbMfE/AsG1PWpT3Bx2psDpYK2CXuPLFMaEc4oZYsP+rYNfgAADuUJrarnIQxljCQXGENlVnHgLGebPcXG5L0kKBS326myv1SsCUhTtVkhY7A21En2t66pQlKjpLgvECMDv1uUEo9uvhOwbX/EG0a6n1HmBMWz14I9Q0nGh/pGao0U8DKUO3XEE3ekyGAAMHokpZWO1qofhCKc8hC5kWa6QTh/gYFQe5KLVAAvA8UAz7od2TCDr2HojZeKs4MzCF9u7Cv09qfgwvfCxKdfxKiTX5788wDgcIeERc8bC2NDgT8nFqSmU84otIWPG9C3gr3c7FL+L/X0YWXHA4DZMJskWc3EVmW/l+HFSWzUsKhwikga+wj3XVec7WKYVZ22tOddIIjIkHU9vR7z34IfGuvlkdXyXqZIlk1+Pn8vejwD/aQ0CSs2Ru4SYR+ttpoWu/FQrWNxDjzqYRNAAA', 'official_art', 'Kembali ke Vice City dan Leonida bersama Jason dan Lucia dalam kisah kriminal berskala besar.', '#FF375F'),
  ('marvels-wolverine', 'Marvel''s Wolverine', 'PS5', ARRAY['PS5']::text[], ARRAY['Aksi','Petualangan']::text[], 1, 1, 60, 'Sep 2026', true, false, '18+', '/covers/marvels-wolverine.avif', 'data:image/webp;base64,UklGRtABAABXRUJQVlA4IMQBAADwCQCdASoYACsAPu1mpk2ppaMiMBqqqTAdiWwAuzL+ptR76E/npNNA3nyfOtEXEaBGq2b5yt9uGxZwUH92/m3OTzYmVj8J4R/+ghLQt/Dn/sviiQuSEr2AAP7nHXIA1Q9f1/yQbHvffsG0HqChOTBL5Px5M7fPo2k25ghGQTFfBsjuIku/qEZ0Nnpk+n1BWtg8LusL/kcD8vajug7rNSLauhQ+OMSTeFdTiq7cXf59newQE6a93+FqcDZPduKDF0UPJ371FzJ/Uv/lIOeqtaWMcZNqKqePsmKTH4yNxDf6mSbdrexqIh4qMWKDrLXh0oQojNnY95i+oTQ8MmXaSYDAVunSAl6rcpdsLRfvWlKUbFrQDhsq38HIjqNMk3OOMbQT80gMIC4rbsUb30P6FXCHs5fsPOGy82s/OvL6TnRonibKu52pLX+FerUKKMfKQ0uTBp9xKRG/4CAecrRMNHZFHfaE6MBfBOOGWI4smDORJDSTmbWMZ6L82M3qgaiTk6ggkCqWT3p3DUC2rZ3ltmkpNbcfCImIcnTPpUsr1IUq9zHw9ZFmHG7Tq/mDUv/zWnsNxclkSd9ZPFOVvkNVFErhNxGwAA==', 'official_art', 'Petualangan solo Logan dari Insomniac Games dengan pertarungan jarak dekat yang brutal.', '#D97706'),
  ('resident-evil-requiem', 'Resident Evil Requiem', 'PS5', ARRAY['PS5']::text[], ARRAY['Horor','Aksi']::text[], 1, 1, 60, 'Feb 2026', false, false, '18+', '/covers/resident-evil-requiem.avif', 'data:image/webp;base64,UklGRpwBAABXRUJQVlA4IJABAABwCACdASoYACsAPu1orU+ppiQiKqoBMB2JYwDQOSG6gSaut7D9NEhfcehAm0PLjCp27aguvcMV6VI/pwqmAOkXcQKJ4+Fj0LCnOkAAAP7kW7rN5iIIWmfSv9YWQ1kvzRd8QaQ0O9N0sqd/mmKEzClp5VeqJZKBvJwDaNjhwOEU7lfm6BlXxg2UOCXYPp7Res+s326xCkbkjhdWFiF8X3/IvP112QLr+5WcPYoSzzAksUgzQE1pdG8etBUUALXMQyLXa8lah4pMna01/qphfY1WHNcSAs7d8j1+KjaqRGKkKFS1Xo3hX5sWeiIf0iHRcQOpoGklpp+DH2dxUfcVX7PDPfzth6JEcPwHZI8BrkuNX3HX+RoFlARxOmIbNNIIPFNRbsR4hkLKGLnK4ilKuBr4mrbCjucmLQ6ffN9ecQBDBCZ3bSeJ0P8Bfe8oYS+9Rfj4AKNnsgFfA96WMG+D7xGiFdwp6UUWSGd4NwXg6GThlYSTeI3yn6o5N90sekY/7mXrBdIynENLO/HTcCy/aZgA', 'official_art', 'Entri terbaru seri horor Capcom dengan ketegangan bergaya sinematik.', '#DC2626'),
  ('cod-mw4', 'Call of Duty: Modern Warfare 4', 'PS5', ARRAY['PS5']::text[], ARRAY['FPS']::text[], 1, 1, 45, 'Okt 2026', true, false, '18+', '/covers/cod-mw4.avif', 'data:image/webp;base64,UklGRmgBAABXRUJQVlA4IFwBAABQBwCdASoYACsAPu1uqVAppqOiqrgMATAdiWUAyn21kfgEGouMFwnoBbkXAU8aNObb/cCjiOTLDpswXDsSiFw6M6MAAP7w1M+WkChTB+8ZiCFqdFOlGstTf/Uw9RobA4IkRoBKWolDkl5uEdMEzLuVYiiGdUqz1a3bHkO13jpIIKTbt9oRyFQyK57OartdyppTQmRTdLRsNLLwzEQI6IOOpNTizgGue9X1HZxDwycsKleVGFNEWbxq3IKDPZRZVaK2aRl5OKeiQR1K2ub4r9ZlYlx9YRURURpDX+rFAlGTnPgJDPGeWPMNN8mFm/XeOKraEngVSZgwY70kAhfcjtPdT/DG3rONjDBwJn8JY17SWOIwmOckOi9srXOQrmnE37D6YMDwyYM9lqMR5+XdD7y3AmN3hPdqNQNvHB4Hpdcit+DNSYst2Swz9Rme3WFUCfO8tmURikrHUvHAAAA=', 'official_art', 'Perang di Semenanjung Korea dengan kampanye, multiplayer online, dan mode ekstraksi DMZ.', '#EF4444'),
  ('007-first-light', '007 First Light', 'PS5', ARRAY['PS5']::text[], ARRAY['Aksi','Siluman']::text[], 1, 1, 60, 'Mei 2026', false, false, '16+', '/covers/007-first-light.avif', 'data:image/webp;base64,UklGRjoBAABXRUJQVlA4IC4BAADQBwCdASoYACsAPu1or1KppSQiqrgIATAdiUAVJPGoaeklOYmMYylZapUL8bR5r4FZQOP4XgL12rnyKibD8DTXS0h7goirAAD+8rEA7iv5JkOO7XAIvzgOunQ2nGma1zeY/BfIePHmEFrev5x6+SxqkJJXLYn4gixUidLOAAANkbcwwFFlEBW8ANPglTuGG8qJqPFdayMmT1XpcY2GWL912tRwWaCFgVUeKeE1qRecO5ahF/6y1jtOepI0g8inSrkKUfVUrL07VfmeEIvEEk02oJBzRTkQxu/CWzVepmfc0uCB6YbomQhJwq0B9HZFu5c0UmtYncOaDlV9kndIdxS0qAGH2P3SFRgh1r6RbweHb9B2rkVohTCqdW25wI44Jk7h4Rj4WslYRWWKgAAAAA==', 'official_art', 'Kisah awal James Bond dari IO Interactive dengan aksi dan penyusupan.', '#64748B'),
  ('saros', 'Saros', 'PS5', ARRAY['PS5']::text[], ARRAY['Aksi','Penembak Roguelike']::text[], 1, 1, 50, '2026', false, false, '16+', '/covers/saros.avif', 'data:image/webp;base64,UklGRlQBAABXRUJQVlA4IEgBAAAQCACdASoYACsAPu1oqE8ppiOiKqwBMB2JaACdMvaKoHgrpVJIPAJ/vU/P1zYe9oXCmtNaNjq9yyjWOpGrl6JgkLuQ4TiIfcAAAP7xgKeIOPZE06jqCPoGhFAwNrNZL0dQwFpk1V5jHEeAmgwToTaebq7bQv8BodW39LtAwA+TFxyTYgFSp3ArbMECJj7vYW5cyQEoaL//VC4e+8TpZRufEw8irgCLkYeQY1IBut7/fCPL4XxcLtM4gaxUIwCMPN5XiRgi1AsQPR8t6KJhD589jbm65m5UwAABr/JPghQWAYj6UGvUHq2q4AMMEsn0+NzEkTbUA6nMHWDIc1hnswg9s4RgBy9TCJNgPUDIMAn7cfneX1p0HAOztnE32RqikmiVrsbdZcMLClrQf5bY/1FbI7deQfCLzyIeH77XTH3eup3qp0GwOgAA', 'official_art', 'Penembak roguelike dari Housemarque dengan pertempuran yang cepat dan padat.', '#0284C7'),
  ('pragmata', 'Pragmata', 'PS5', ARRAY['PS5']::text[], ARRAY['Aksi','Fiksi Ilmiah']::text[], 1, 1, 60, 'Apr 2026', false, false, '16+', '/covers/pragmata.avif', 'data:image/webp;base64,UklGRvQAAABXRUJQVlA4IOgAAAAQBgCdASoYACsAPu1qq1AppaOipW5hMB2JZQAIEDiBb0HGiUGjwpTgeJlCbDO6yFrA8JK5zcOM/wAA/vlols9TD4xSs+kktDkkdx+F4cPDmXyeySrUDzaEvsnvZa0XE90d2/FSdGGyjtv5xeebaoI9WhzSkyEvlte81shICUSpryGC41Taei5DKBB4SKKd5C1+zGW/kLHylVhbkrfBq6F3/UqFqJUe9JAVlrZaD178NPSYpp5ECgun8mxmhQMKhagTIf/Eyc9utoTscopnCuwnztexw6Gj03/SLPgZXb63jgnff8PZIAAA', 'official_art', 'Petualangan fiksi ilmiah dari Capcom dengan latar luar angkasa.', '#38BDF8'),
  ('hades-ii', 'Hades II', 'PS5', ARRAY['PS5']::text[], ARRAY['Roguelike','Aksi']::text[], 1, 1, 45, 'Apr 2026', false, false, '12+', '/covers/hades-ii.avif', 'data:image/webp;base64,UklGRmwBAABXRUJQVlA4IGABAACwBwCdASoYACsAPu1mq0+ppSOiKqoBMB2JZgDImzLQgNnoMKZHgPAVMIQXHKQg7Xwv4Kt9sf7yKbFC5C03qf9DUa91es9AAP7kFyhkKuBaTxXeWQMkTM6B1vU1Xgis9hWsZISXmqFyzSqIhSbubdION7XPVcggy1gv+o1xPEhyrhQ5dQ/fXgSTP/4QEK+Xz7A4PhttDztm997yn+iYs+hsVh6XlBqrZXstj6UvL4FdOY0GlCyBCC1JQzm8mNYdnnmnkCH0sVlXX4GvDDVkBp/SAw5SVugkXtsmIis7Hbmlqtnu92uxdUzwzZP1RGFLWYl10RpsERis6BpBac/aVr5MiNQWfIXCb3VUJG3SF7ZZTzlyhlhxuLBmTpxzb8D8IJ4UpHQVFjUl9fJHZrz6lGGhCceDXXXpwfDsbcUJ8sB5j8ReyfudHLF8Pp0gdWJ/7JVVADKpAbIMvMuL6GhokgAA', 'official_art', 'Menembus dunia bawah sebagai Melinoë dalam sekuel roguelike dari Supergiant Games.', '#10B981'),
  ('fc-27', 'EA Sports FC 27', 'PS5', ARRAY['PS4','PS5']::text[], ARRAY['Sepak Bola']::text[], 1, 4, 30, 'Sep 2026', true, true, '3+', '/covers/fc-27.avif', 'data:image/webp;base64,UklGRjYBAABXRUJQVlA4ICoBAAAwBwCdASoYACsAPulkpE2pJaMiMAqpIB0JZQDGvbJSC4xSazLI2A4igUe04QsttzyzfI9vSewSGIC9EokwJQ+J4gAA/mAKQGASZyX/FjTEyM9aLZYea/bjY6vmfkWOsSPMi9gByXwYiZbUah1Un4ZPrOpCjN76+sPaFJ6G6PBCEqhjV6BTrhTQOoUkfGEScqjeEanjZ2SKcp2XFHQmPKHoLeDHemEgiOFgFO2iHHq+b/zW2kOm9kA7EmGnc+o4g+pIKqKMNzwizr1sAKoCNL/H0CmqTiCg0TJFE+qXmptx+eEkLcxLckNl5Myv+28kyJjmOkeZY0oujALOzdBPRm9D01pt/PuoJYEGLtwvL7qAIPw/2ruLFpkk5t7qLON1Q+lU2Gchzv65dAAA', 'official_art', 'Edisi musim 2026/27 untuk duel 1v1 maupun 2v2 dalam satu layar.', '#6C3CE9'),
  ('efootball', 'eFootball', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Sepak Bola']::text[], 1, 2, 30, 'Rutin diperbarui', false, true, '3+', '/covers/efootball.avif', 'data:image/webp;base64,UklGRhQCAABXRUJQVlA4IAgCAADwCQCdASoYACsAPu1gp02ppSOiMAgBMB2JbAC1GoQQEfnfLiwHqAu0veZf9M/I613AzTBtECcIcZxVN9NMTuFxhq6lkkqf83kXMUIjkzgBWfmyccN/tioAAP7xFHpG4vgzR5JJYdSfwEcHsPFKPv/HmN9c+NYucGT7ylxFjyHkRzQ3TDsCKVXNjGjCdV5DJI6YT7u/uM299LMrhUcz61IVy9Bb3c/gkly16wxlZQd7jAcGY47/qQhvGgHkF0Nfl4bWI/JKzt5CAruhvCLGbUWB96D8EcOP9xsIOMpTXRdKu8SdghYNTtBf1DcLe4xlw6sEjSEoojVKttzJh59tsySWggZqxAuz1WlAzSJzmFM/Vwe9RxwXrrAxF9H+8sefLL5/kb2daUpHxqmWJbxOg3/c+C7/F9UK79P687tMWGdaZEzZkAVbAa9aWQBfsE1L8Z3G8wcaYq/9TnI9mZi/kjUvW8V8g9OQYtgb07vr+L6U8Pq9+HGfWA/tugLsp/9ZOQTyDPbjU+HItsfhbLqyRV1WrGjFfRmm2G39ptJWqGjeWwXGjF/T2D+GYuq1jzXaeVGJMjKXffr2/Kd7IF4PwQGhyZEq1/YPpxF13ukGmMyr5N1grCap1p5scsOpupfmd7206ivbYScR8yStSF+VGM0W4/fJc07KveMc8wOW/kjv1ouiM98QuAAA', 'official_art', 'Sepak bola kompetitif yang ringan dan cepat, cocok untuk pertandingan singkat.', '#19B5A5'),
  ('nba-2k27', 'NBA 2K27', 'PS5', ARRAY['PS5']::text[], ARRAY['Basket']::text[], 1, 4, 40, 'Sep 2026', true, true, '3+', '/covers/nba-2k27.avif', 'data:image/webp;base64,UklGRq4BAABXRUJQVlA4IKIBAACQCACdASoYACsAPu1sqk+ppiOiMBVYATAdiWwAnTlBUh4u5gd75wy8TU2Si0xCy51m7T/rVr8QbcfJVdV07WIXpUqziMuWUZGBPaYcAAD+zgA4AeHhyLH6B/DFMfe4HQXY19Gj1a/1R/nw/+51gPFQBgtVxfo4/oZorU836/J0rEssu395tALn4J11GKuflgsCupqrVmvEvMcJNrThF7vJDvpjQp3tkNmJtPsysL7Y0ZZLW8kGJ9r1G33y4M4Y4Fb887vAUi5nJkkKGzqbGBvrzddl041zMSRztGyyh/p43SvmLJxmrPLmmgbESwEq+fGHWxSIjytDnVky3ftbaoAFBqaIqOBEXU3O44tY4FUo3IKbC1/m26Z+sD3jH2fktOXws0Q6fjcB1CGn7OM7Oiodx4HLv7Lw1YVdsg0GOWBD/+IvtwlreeP+yJTQEr9zDjHjrZK2ieDnxuvdbVfuL/e36pLfGYXQX+Fbkwax9MSklurkHvmywXBrQShpi7DWYH3J443dI1fhhbrArMUxqDGNsMbQfSe8ofn2a7HI5VaTAAAA', 'official_art', 'Edisi basket terbaru dengan pertandingan cepat dan mode 2v2 bersama teman.', '#3454D1'),
  ('wwe-2k26', 'WWE 2K26', 'PS5', ARRAY['PS5']::text[], ARRAY['Gulat']::text[], 1, 4, 30, 'Mar 2026', false, true, '16+', '/covers/wwe-2k26.avif', 'data:image/webp;base64,UklGRqQBAABXRUJQVlA4IJgBAACwBwCdASoYACsAPu1mp1AppSMiqqoBMB2JbAC/WQz1DNJ20kH4TIopcCYnp9xusMLfGU7dacrN22TSVuJt0im/MGENh5MAAP7sV5CDODgyAK7BN2rSnfC8A9tDtSzhu3c3ID6tBCJ3NwBRRxA0Ip6UplsPSDur8Ud6H13fxY7uGe9IhsMTn+o4AoXXLSKG/9+Ow7uddNBUe0NW4JsEskHoaHn+3fz3+qsLw6Jys67bADKMcmrR72MqoISnHPaUvssPoNqfoxMEzU/a8vd9/0A96CWZC2/V4Xra7Kka/y8L13ZRjqA5TWgVq/8lB6+jOZLgFSJ4O4w4Psl3m1RZRGzkKgdiqMjKxj0opWTH0UOzEOxpj25b4N7V3AY//sauclW19Vt3WcJwCHwjAsEr29Ck6YzZczPncY3w1xhSKCt+Fa+HMMYOQNaEjc6OnjU3Lrq1GKoxfwjDl81J2RtqCKyxX1+TnlwqyJDjC+DlEL1lb1tiNgqCvIvRWz8kfcAR7Pi2WMAQXq+1m80277pCfSnJ1E6xZIi2AAA=', 'official_art', 'Lebih dari 400 pegulat dan legenda, dengan tipe pertandingan baru seperti I Quit dan Dumpster.', '#E11D48'),
  ('ufc-5', 'EA Sports UFC 5', 'PS5', ARRAY['PS5']::text[], ARRAY['Olahraga Bertarung']::text[], 1, 2, 25, '2023', false, true, '18+', '/covers/ufc-5.avif', 'data:image/webp;base64,UklGRsIBAABXRUJQVlA4ILYBAAAwCACdASoYACsAPu1qqVAppiOiqqoBMB2JaAC7M6sHIB1YLywNJYzyHxqvYuXVpD+/lXevm0771Df/ILrWgXwn9OCzzsOO0s4bAAD+6NBA4OUPhJ4H1o88siyZ9ACQwDm+hbvgwbIDTdlOeT0rANxB4Fo1L4X23bSgXXMzaTRUkG5P22XSQ7Jtmh62LsvQ5K10L9ojjQIGaoaeC1NhOGHg6Sc4KwpHmv/os300Wdl1OOsqPj/3X5j16QiD8L6FPTbH96L1uw76PEtfQI00ldNp+0EPCGNV+fewjBVDlM9Y4cqqOuuCQaVOZZP4AWN65iZJ/3aRl3hJ3tUR7gNOvU4KZszwSb8thWbZYd/7KNjPvJzUhLDCBCcB+WmR3XQdyDxZbl/+75tXg+qcuQMgqCnvyKpeAKR/utB5M1UxU066n6FI9OWHm+Es9fPzrdf+LtI3UXMrELLXRBzE7mQFJ8v2Rwzdt6+V74nB14iLXVNEBI0tNHaAZrjqVMcwuU7BNO7vR6vc834ISKh2mIgW9hYK+hwGjl1Qli7lM0TU5n+F/s3t8Ht8ztTmEYlf/Ae28bOSs0YAAAA=', 'official_art', 'Duel MMA realistis dengan kerusakan yang terlihat langsung pada petarung.', '#DC2626'),
  ('f1-25', 'F1 25: 2026 Season Edition', 'PS5', ARRAY['PS5']::text[], ARRAY['Balap']::text[], 1, 2, 30, 'Jun 2026', false, true, '3+', '/covers/f1-25.avif', 'data:image/webp;base64,UklGRmABAABXRUJQVlA4IFQBAADwBwCdASoYACsAPu1oqk6ppiOiKqwBMB2JbACdMzEWZqCAKUDo1Q1trinKZRqBNFzMCdeLwEYb5vNQrL5JnT6GSAraRZdWoeAA/usbCMOehYL2Q+aHKROHMhk86bs1teC+PncixZMT7U+2IeKyTWcQ/uast6akqUybPX5ChDBMSwYwJOgkAlozunHqV4nnd14ZXefNHZdHV00NZAgwzk4O/wh4PK2mTN22gZzqFSdg14H86EZbbgebwPZCScwPk6K/8mxVhsQ1sCDtEJKioAuYnSvh9DqlTJm/zFNBNVzDbnLm3fg60vSWZ0D54ERJtG/soZkm1L4FmSG4ry2Jv/gP9fjqxfJh+GoTdkhZ0Wzk99Dx027TPZ9WHIA149miuR6L5VHgPvNDfboMIOOK5Nfel7OugbuQtXxsHGJT6+CutvJUxXNZqAzhEcTX9bwD28jUHAAA', 'official_art', 'Musim F1 2026 dengan tim Audi dan Cadillac serta sirkuit baru MADRING di Madrid.', '#EF4444'),
  ('gran-turismo-7', 'Gran Turismo 7', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Balap','Simulasi']::text[], 1, 2, 30, '2022', false, true, '3+', '/covers/gran-turismo-7.avif', 'data:image/webp;base64,UklGRrABAABXRUJQVlA4IKQBAADQCACdASoYACsAPu1ip02ppaOiKq35MB2JbACnR2PFMNlrG59WyXCvo94xdeRtofR0WULwaAdspWqyS1+1ybRAXc2Zk7O3xJHZfHQ51xgAAP7PJ1q549u9wvk5Db9dyccf8wzdvOVccaCLBHCT5Dvin5C9XwRAHAzpU90XUVWgpBSFa+hS8pM+lwAptXqE1UPR6qa0DTx/pTMuBUkjYPM5w5lIT3Ju6ixl4ZWI2eM+EpPy5O4Yy2qj0D7JRGhvF8VIrlvl+/xgyoVOHMgCdd/mV+9bylPVArn71j7iWXckUPuBid5Rj/QwlHgNbFl7R8hc4zGdrouoBn7kWr/aF8COl0a8z1UWO3lNLJCd4etG4gpWBLu+rND6yObVH32RhnkK7S2rRMCcyuGt5XyC8DS206CB5lu/YMt75locPtzTRZToIn/KA9Dj9aifkmD3SzUt7isV1rh1LxPY2bHedHRuKFto/+0kJUiueSL0P5VhnsJj2/l+EXGktskRCkZt/rr4p0QQXh2DeYuGXy0T3lIH1LRiDynCgWJNvBriN3z8lbAAAAA=', 'official_art', 'Simulator balap dengan ratusan mobil dan mode layar terbagi untuk dua pemain.', '#2563EB'),
  ('forza-horizon-5', 'Forza Horizon 5', 'PS5', ARRAY['PS5']::text[], ARRAY['Balap','Dunia Terbuka']::text[], 1, 1, 45, '2025 (PS5)', false, false, '3+', '/covers/forza-horizon-5.avif', 'data:image/webp;base64,UklGRmYBAABXRUJQVlA4IFoBAAAwCACdASoYACsAPu1qsFCppiSiqrgKATAdiWoAnTKEiRgkK4EcxM0PnJpkrj0FleOCjAFnMyv1tp1ptSdNKiHBNklc3LYFKbfAAAD+1w/HoeRYIoeZQgHPiBi1+QY4k/I4nD8dnfo6jqU70f+moz5EE1koG9O31H32y+VFaV/rZvcEhiCSWUbK1deNgyTl+mIAPoyf96kMQwOntJuZpoNormvJ1/q5pH5Dxuh2P15Z71R8qWU02MjcGUk2BvgCpAwH8rtWfXNj1kYIa8AL3EKPvxtwoprfx2v0f+JxPP6Dp0IPUp0ybjqKYfqU/imO1mBzyygiXXguyh/TMDSkIGbVbtF23du7zPsqsiblDZ0TPy9PwBUkwPnBqe8e1HFCkpljPdIAS8evw5bRJNDGk9L2RiN611+VnAPGuESPgq/dSzjEDy7Z5A3VZy0/cgFfBmazbah6a+ujjQAA', 'official_art', 'Balapan bebas di Meksiko dengan ratusan mobil; multiplayer berjalan online.', '#FF375F'),
  ('tekken-8', 'Tekken 8', 'PS5', ARRAY['PS5']::text[], ARRAY['Fighting']::text[], 1, 2, 20, '2024', false, true, '12+', '/covers/tekken-8.avif', 'data:image/webp;base64,UklGRkoBAABXRUJQVlA4ID4BAADQBgCdASoYACsAPu1kq0+ppSOiKqoBMB2JZAC0Nd4RheSNIv6PnONWyoj9S+CSGLk188snv+X9+B94RDuhyAAA/u8+Hj+a3hyA/r18gfnGzMvKyQLzDSGJGMj2AB4xnhvF3zFbuJ1SzfqoBz2hqKAMyKbu4ZvP3e60g0HTOBKb88PbE4mX3QlwKefr0MPXOqKgSG+uoGqgBl5xAOF+7SmRcpBWVfyuzHnqjqe0uz3rrl64uIMWGfyjMZ7YX4Tr+DjQeCOgYU4ncBdGdGWA4BYLWn3uAG0rUi57gI3+3Erv/HSL1K7tawijXmhtr8gZLUIL7hbBx2Oh7m8oTTUtzl19uuOLn3lzcDPRyRgBkO4rtamsb1e7BxJRCzrYBwXHXyY9bmLdiJ61bkL5hEz6R2fuD78KZ3zfwz4Nr1gAAAA=', 'official_art', 'Duel 3D yang agresif dengan efek pukulan yang dramatis.', '#F45B69'),
  ('street-fighter-6', 'Street Fighter 6', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Fighting']::text[], 1, 2, 20, '2023', false, true, '12+', '/covers/street-fighter-6.avif', 'data:image/webp;base64,UklGRuQBAABXRUJQVlA4INgBAABQCQCdASoYACsAPuliqE2pJaQiMAqpIB0JbACdMwzwJZoGt27vPc2TWV89uoJK27KroDqGjX9ZRfjoA+r5sfNK2xo3EuGj/XyJp8qZIWhPlOj8sADfNapvUCQFskq8ZvcvUz55H8BK5Zjrt9sK/df4E11lPfvlv87r/k6uhgioWLGkIr6xYpbKIylcW5wgL8vtJdQE1xBDhDIl6P++vb/3q5qSs9HZybplzTUu/ivLSsammlj58ThRoanKyjZe/S2GzRSm99sOS0XNJoND0lHxhAH16+zHFo3hcsSv7BhSEGO+Fvh7xg/XF5cMgfvI1mBiTSe1zSpUGO89osFDxERCm45up6eMLlObgILzNhz16W62HIZgioZmHOo3MyhlKCzGmWZvlcn6hv4aVL3Gs5FxezASjTn6egPLSZceTvVIa4e22AYJdZb+Jji+0VjOxl3LrChyPawqPz/x/glN4Vy/f/F06hNSQGhkMVBqcaviQf0K2GZ0TBsFocK7aiEHqcq80bJRffhLpUTwva9U6Otww1tbVhiuA8Pryqzw2vosVoLJKH+jhK+8V0yQtAKL2tdOc08yOsJONv3Afq5N6kciQcrb/hMSyRaFN2ygQmbW0aoHUVOoAAAA', 'official_art', 'Duel 2D modern dengan pilihan kontrol klasik maupun modern.', '#FF5A3C'),
  ('mortal-kombat-1', 'Mortal Kombat 1', 'PS5', ARRAY['PS5']::text[], ARRAY['Fighting']::text[], 1, 2, 20, '2023', false, true, '18+', '/covers/mortal-kombat-1.avif', 'data:image/webp;base64,UklGRggCAABXRUJQVlA4IPwBAAAQCgCdASoYACsAPu1kpk6ppaMiKq35MB2JbACdMoQQFpc9xe9wINvJzyunFbzujfkkusQKEgsX1NidUbV1pXk2G8iQfy1buve1vGeQmgPpzxYogsJnM6e8AAD+8eBXTZzhYIAKBDZOeZ1M3eXiREkKwohNql00x+c2gi9nPROk2A32afLFPCxwqtkaLUzyZZc+lOkPrEVQGT/QLqUDcC4u349ZlaQvmKtXNw0CxTL9lj2OjL7rWtUFgPeII1BkS6mPnYWfXy+MX7kfujcaemkNGPwCatkmdZk4P43HB1JxKPAm0KzjhF8Zemu43DohV1UiMg9goqyepVUxpRvKKYMyMhpNm0rP+gSs+N9e+mvvZfJazjj75Ah4AXymVQF//aYWwcfZXqOucVnqI+ci+Ui9LFCGRxqimIebSk8oPnCZgrppcvGoocSi3tGlym0WvxwoiJVwTzlMRsOCHYfYM35MwyJsPvrnyoSnLbP+Ors5doS0WOZrlAyRGTMJV0gMTE6U6H5du0/3WlLw4+X5TgadLKeAwcY7bD3vbWa6PfeRZHO/Lupcu0EHwHAIRx6X2Pibse3xnMIdbw+cx/yAoePb53wXITzaSmPOdURJ7cVtox/AqsVGvp9tgOdSljGIikJzia13ZvVBk/Obfwn7JwYIPNt9lkyocchrdwAA', 'official_art', 'Alur cerita baru dengan sistem Kameo dan jurus pamungkas yang brutal.', '#3B4BDB'),
  ('mk-11-ultimate', 'Mortal Kombat 11 Ultimate', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Fighting']::text[], 1, 2, 20, '2019', false, true, '18+', '/covers/mk-11-ultimate.avif', 'data:image/webp;base64,UklGRqgBAABXRUJQVlA4IJwBAACwCQCdASoYACsAPu1ipU4ppSMiMBqqqTAdiWwAnTNQunAX4atk3I0EJvrTCNsKZdj7X6tRw7if6WJhcXFUZHWk5MsONDUadZe+egyhM3qeSUZ1XCv0oAD+6pdoK4Yov8Zp7wqfBmlzZX7WXFXGJ4R2l/vk+wL6AQU22yuWPBzuSbQxNxNa6O53Pozo+K/6POcW2SzAwtwoiGrrcaY6XIAtsis3eaFE9i/jKmb4YGi/mwLSwMieWdDRKnC7qoeYrvW+X5P5wiwbAuJxrSWsU+ClOSwnlDqDUl5gFLzJUks3eWo2dCOGge5z+hTeER5CNQ4Gln4rWkI2TPGAal9cbSNhlk/0kET+vr5WdfVY2fP8gSTRmc0xhsEdf+UzOvmuneJBQMmtUfBlFQUL/6mvbILXTURIEuXzSashi+g9doKVlSgPikpL/g/Zu52Y1f7JaYVjo8bMYpQGu4kOsZiT05LJFG+2bqMJ9hOx37bbjdc3SfElSIUymT5BG4UMSeJLOAjsONXR5AaSRDozyF9FG8yuLikh7WsnqbYRoAAA', 'official_art', 'Paket lengkap MK11 dengan karakter tambahan dan mode cerita.', '#F59E0B'),
  ('tekken-7', 'Tekken 7', 'PS4', ARRAY['PS4']::text[], ARRAY['Fighting']::text[], 1, 2, 20, '2017', false, true, '12+', '/covers/tekken-7.avif', 'data:image/webp;base64,UklGRpIBAABXRUJQVlA4IIYBAADwBwCdASoYACsAPuleqU2pJSQiKq35IB0JbACdMoM2uKJdsw5W44ky5Sv5a9xfr1o9BE+JcUrow2lP8xWP2H7yDKck+3LoagAA/u6gyO6mj/im3mr9Lag0aBYjeaML9o15G5HrZM9fOKuFxNnaAez6LHoksJvYVtMp55OGH4MFd0XZUJPuAQvUdhhiM8MKQUH4vBNUbDhho8eGoU0hnFNpSuW2wivYrjGnmhwZLmNeOKKiHiyLCa7HNvY3UWiPYUkdyDR0Rpl+jJe2KEyygYDX6pRzT+dVVEwafr2bK9xXR62XyO7PSFGd7sD5j+kvajlm90ZTP766qD4uyLKqqkrknH3w0fN6vlhhx44B6lJfY/yvGgsbZHXGqlWnqFjLaiO07LkDPBnodQEdTd0P31mOu6D9Tz2wBiQSH3kbemKnhpYob36Mc5i8sXnmgwL3PtD8n9BztKSyKZ8fW5TR7+GBH2DdQubBijbeE2aoCafxqlaheaKmuW4IOZRYHh5B+Klrq+xEAAA=', 'official_art', 'Seri Tekken klasik yang sudah akrab bagi banyak pemain.', '#E11D48'),
  ('split-fiction', 'Split Fiction', 'PS5', ARRAY['PS5']::text[], ARRAY['Co-op','Petualangan']::text[], 2, 2, 90, '2025', false, true, '12+', '/covers/split-fiction.avif', 'data:image/webp;base64,UklGRs4BAABXRUJQVlA4IMIBAABwCACdASoYACsAPu1grU8ppSQiMBVaqTAdiWwAsR7//Qqs0tUzSi5ZUBcBKuO5NZuOwtNclefDjhb4HFlMox5zr5k8Ylue60v1YAIAAP7wxe0r1eND26eGGNN74F9ra7+QNbS2lOd2CfyASJiyJ7iYj8fssFWiWVyd3usipdZzlde/GnRt9BtLwoulGmtmhtODyidEMI7RuR+UH86mRfFXDX5IbeVmQg07ofjMz9K8uj2HcYe6DH/2RZ5Dgm7ZVSQSnkVmkEGAZ+qlehqG6zdujH02Uul+PFOKNuxXfK6EYf2Jamxrs1Z9zCm0vlG/ICPtTw2TOEKxUBbr9hes2f2mko9bkWAIEq56tli2aJ4WT6FeCUUmExZS/Up0JM7JNUY8vnZcgV3ewkG9NtaG/m/rDcrNU859Nu7cvMaB5N+5dD1Xmjh07UDi2jgLXdP0f2aRtDOXO1Xupe+SyXq1+O81GuxggFZ9yCx6E5uMW42BFmNFZN6/bv6Z5oZfj/+4SDu4aEWEnVO9nIuUIdFJNgNefkmc7KYUTPM6z+usLTbo61nLEqmJixU04Hbf0awgjenM9cqhGtVeE6qoGJ+Wa5oAAAA=', 'official_art', 'Co-op dua pemain dari kreator It Takes Two, berlatar dunia fiksi ilmiah dan fantasi.', '#28B5F4'),
  ('it-takes-two', 'It Takes Two', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Co-op','Petualangan']::text[], 2, 2, 90, '2021', false, true, '12+', '/covers/it-takes-two.avif', 'data:image/webp;base64,UklGRrwBAABXRUJQVlA4ILABAABQCACdASoYACsAPu1oqVAppaOiqqoBMB2JbACdM6H6itJezwIZwzjGH3Z3/zgWWk+Bj8/ZhsxJfFH5t30jNo6bf/oAp0MHf/sdGAAA/qwgcs23BaER/Lt7r0a3VrUMnSAis/BIkX9zehzZB/2FSDU5s/vZRDFjfnRq60t4mVJ3SV4sbXu1vhK8FjjEa/5vw/Y2VBpG038J7iOXOm9TI/WCl6VgGsXXsfebbfKe6oGPBnoA+/JGbKcrnzK3k/gO/HT1ccuiZDaLa1emqc8W2MGFBfUMA273u04eR8pUmz7XnG7Cer7JFw4U7Uy7OEcjpau1OF2MuaDyN2r8sl766JemQidXjG2q6Q9cZbq0HBdXfq/OcZYpA7ZG50jusCXMAwBuk7Iib/2VUJOHz83M75jYtRgCdgkpofHfJrDzjyxS+761LK3pCZSOVK3HzIUeWxJatmGFYYOoczp6F+5QqqeYSrJ/WaIV/hAD2EsWW9xcNxjiv6jZy3eZAb33jxOPkPNOjWOmqCcg9FQN4jFhlePl8WaIBsE9ZeToj+LZSyyHnnIFs5mu5IKBFIgjoBWFwAA=', 'official_art', 'Petualangan kooperatif yang menuntut kekompakan dua pemain.', '#0A84FF'),
  ('a-way-out', 'A Way Out', 'PS4', ARRAY['PS4']::text[], ARRAY['Co-op','Aksi']::text[], 2, 2, 90, '2018', false, true, '18+', '/covers/a-way-out.avif', 'data:image/webp;base64,UklGRjIBAABXRUJQVlA4ICYBAACwBwCdASoYACsAPu1mq1GppSOiqrgKATAdiWgAqSfuR1iQmVmd+yHrLlpbeHiR3ElBLat45FjzDlnlynGiaUbIc31fIMYAAM3yEOWvSR7oLO24VzeUji9VQm3tG4j5YTVL0cB/Aq0YUJeoP8wo75VwDBF6mT2b08OTQrk2turVySHaG+sL9TR/2nFIzjywjq9V+Co4yzblZ3Bz8r+ZFGyn10Kbij46Y+oWeHZ+bSLAG1mS2kSxWaxuBSDngEw+2MbqZzTd4zueFdxavhe7usI3E1IkyUvcZh3hS4dsOZakGcRFVCU3lWY44r4/qQ8I7amuN4B8++h4FA1QEh+p75MNvLJog0HWobOuG+CiWV5jSmpMYYReZK80KfAm/qgbIwqXRxTAAAA=', 'official_art', 'Kisah pelarian dari penjara yang dimainkan berdua dalam layar terbagi.', '#EA580C'),
  ('overcooked-2', 'Overcooked! All You Can Eat', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Pesta','Co-op']::text[], 1, 4, 40, '2020', false, true, '3+', '/covers/overcooked-2.avif', 'data:image/webp;base64,UklGRvYBAABXRUJQVlA4IOoBAADwCgCdASoYACsAPu1mqU6ppaOiMBqoATAdiWwAnTKEgsyBKu1xIpUIDbRc+v6AN5A3nCZFyd2nMNLjCME9YqqEwrx9gv7izaSUWc4dSwEHvLn7PpbgxQR5/RDfqpdm+QAATScWzD73EIwKb+3dKfsY6rCz5z4kTL0OOG08/jhNKwhMPfaAB1YVJmTg9ov+s/5dzwVRmGDqRf/U7c1RetYHULrRy9GpetH9ekalU6mWM8uxvBCWw+GxPXWdnhgbdt5S54Gxp8/4krjWT2P8PIiGIBcfSktC1CR5JRcqURSmg4EqSBE3Qh3W9eWRAAJPyffC058bDLp+ncotVeP7evpASaJkXEevtBUB2w0j6ZlpOX1O95nUsbzfe7gfb4rQZtlXuSocaMdgS46sFQYZj/TJo6k8VekHr+K8Qi2O0Hr7S3fiCG4OkjQE1GEkySWcWK8KktmDB4Lm+yWHGHcVPHN/14RgGDLZH+Y3y9/Y/Vnq65TvrKNtErMim/qFB5CL4i3SGMsYUSSDwD9kFxkDD0+sqq5zKHtOKqkrXewUJt1jgjnflQNEwDcyxH7/xfIvUppB9SXGX+kLyEcbGTWCPOFP38IzsX1E81lsWP2FnTGCQnge8BzDWeOwzBbHhuBjetAYzMLjX5OeFgAA', 'official_art', 'Memasak di dapur yang kacau; paling seru dimainkan satu meja.', '#FF8FB8'),
  ('sackboy', 'Sackboy: A Big Adventure', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Platformer','Co-op']::text[], 1, 4, 45, '2020', false, true, '7+', '/covers/sackboy.avif', 'data:image/webp;base64,UklGRuwBAABXRUJQVlA4IOABAAAwCgCdASoYACsAPu1gq08ppSOiMBqoATAdiWwAnTKEgCyA6r4tvvJzyXoAvXB8BGAdgNZLwip1zFLs7X9N+76dIzIZZeMXw+AGI5rOvZCtI5S2iEYhHuB9FQAA99uSbV+2jVvi1EhyQ7IzjVsR9khW5Bu9TjABxdRNaKRDTd0XFQUnKcTME0dbKyJ9ianQDugtIJoPVUsRja1aM/aNYbqExm1Nuh+frKeZOiqRy/RUOQvHB9Gy7mSUBY90IklZhmXcRVWDeMs2aauL7FrpUzYHKa3hwo1zY6PnD7LO6tvptOyriFUDV4LCGgv8i95JCc8AHJJqBAp4I18pfC/KksIv7sMMVDGFc9wI4kcTj/QcBQDDy4wlNOpAgLHsKyTWGSo+gsBYd37v44nhiLFpvzmPXpF7n24gCwk+XxqWoLZSSE15+cWwxOeG02cf4Z4cX6L6NXgKdNQSS2iv/16W0/QNTkWzEbyq2b0lF6hrtHhv4+kdgvT13U1lLShBHSVjnsqmSOZOkyCcjZ0yrBssU9CCaLGgq0l34ckODIZphDeBtSc4M+rnXDn/ExjRP3GfUnvLi19k9BRGZCouyGEEWA64Fb565kTxixX1wq3PMEza/yT6/tWcLEPcdofEaTiuQAA=', 'official_art', 'Platformer berwarna cerah yang ramah untuk pemain segala usia.', '#38BDF8'),
  ('minecraft', 'Minecraft', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Sandbox','Kreatif']::text[], 1, 4, 60, 'Rutin diperbarui', false, true, '7+', '/covers/minecraft.avif', 'data:image/webp;base64,UklGRugBAABXRUJQVlA4INwBAAAQCwCdASoYACsAPu1krFAppSQiqrgMATAdiWwAnTKEdsEk+NGwzif7Lt1eoDbAeZbzwtNN3nr/gMGKbzLW0x7R5Q8BvKjl1/l6+am01cJ6GN8KavTvlflFhoD4Ut/ECUAAAPnXrikpsDntXsWSD8w9VAtiv80hjwornIqWT7AYr+5LO2POWjXfjEvapxh7MO9jicMePk1/cCmM59r9wxbCzbN0/RvreNZ9I9m5kJ+hrecuh9yvy7uVckBzW9lgrPLhHm4MAmhP72TIiVN72df7VFQgdOQ8Ax4frFgD+FixvcTHqvnx5KL6VrY4Y+n9n6GBBq5FeL4vPLKTdD83H+Z8jgGvYVr/XxU2Se80KsfUm3z0fh/XOEiBTCOGInd/oxnJz4iHG+mF70Bk1qGVWLoD5NuNNpuHs7sGF5lFLFeAftZoJKaNfQGcz4fRF+vVK1wlZNBSvxHEll0cn/olw8fAumG4/Ma9+u5TuXcwv9IqEX3nEWprtEi21l22+HQR1wAob+R5jYzp+GyrsjJ+NzzoMnr/nXjwfANtnMyofpPOyrzhHHYLKebN3t8RfVpDcFIKeAYfVZiAkyVImdNKC0k+qwrUAOGM439Si3Vv54ctx4z0e21WOawWQAAAAA==', 'official_art', 'Membangun dan menjelajah bersama dalam layar terbagi hingga empat pemain.', '#22C55E'),
  ('rayman-legends', 'Rayman Legends', 'PS4', ARRAY['PS4']::text[], ARRAY['Platformer']::text[], 1, 4, 40, '2014', false, true, '7+', '/covers/rayman-legends.avif', 'data:image/webp;base64,UklGRu4BAABXRUJQVlA4IOIBAAAQCgCdASoYACsAPu1epk2ppKMiMAgBMB2JbACdMtB/hIEpvCW4EG2Q57PTAPQA6Xj/ZPv0xDQEd25pVYz7wnl1K3tgW0631B2lUPyJIkVOq8lwmBGIvQ2KAAD9qAEaj+A19O2WzXSQG46XXq1qMIrEVhZbM8IHpBuqLBkznzvIBrHplFD8zoImNn2zGwC+ZWiKKuFEpF4ctCw6mDRkQaalXIBXh334r/3jRuibixIC3Gdr9CefmodFVll8ioNpLP53WVF6GiXxR1K+TvNJmduWy9h+DDbVoXYwzjsYrKjQHfdkw2FePSj4Vs29mseRlB/8Ih/g3yVb/v8KO8QaP/gKoGxXhBAiNwl0ySh+CHiM5LrTSs3rHJGq9uiOjhKRXM7N7Mqp23QO5QCAE3Sp7N+OZ/EXIroLbTC/wxlzgfHslyPb7K7RQLwHpMGWycGxwfPpxTnu//lNvZ0Pu2VRxeo1b3h4R1y1i3vX+eLBtvnKhK9TaaeHlJovxDzSRRg0l5f0lXMf4FgtfUzv+rVVoqW84+qLFtkKP3IAa1zUlZF1X4d/pjzMdnzc+SjEFwzFzQavtnQXz2e7zS3hqQem0vjAvnxqO72oHcpcEX7nYKr0fPwUNkHn9PHdybWpTiJAwAAAAA==', 'official_art', 'Platformer musikal dengan level yang cepat, lucu, dan mudah dipelajari.', '#FACC15'),
  ('cuphead', 'Cuphead', 'PS4', ARRAY['PS4']::text[], ARRAY['Aksi','Co-op']::text[], 1, 2, 40, '2017', false, true, '10+', '/covers/cuphead.avif', 'data:image/webp;base64,UklGRioBAABXRUJQVlA4IB4BAADwBgCdASoYACsAPu1wsVKppiSipWmZMB2JbACdMvs5LtVZtHpgG8xEQzu4EyRIBEgG5APaQe/D4YSz9IpzQ8hgAP7vsdFzlv/a0mEkHPeMIlNZ9HLuwv/9ZX+ZXmRYSC4MNyM+s639Df+jpZOLEMoSumxr1dcBX7XhH6pXG1O2guYe576tXP9hC5OtRXig/H8+4iguhJC2IREWrZuBbUTLSqfg1Eb7ChfKftKizgWtWseHi6+bWw3rVXvGFfHUqC+M8ulLmyFCIeL2Eun6d6ZmMlSIkw2WmJb1a3ePAhp8xHQgFYI51ccFKE77sW6LaK2mXjtq2F9W8tdXfnv9WAnvzRV5AVO+MzfSMsmHpUTr8UBrczaG2casOm0juAAA', 'official_art', 'Pertarungan bos bergaya animasi klasik tahun 1930-an yang menantang.', '#F59E0B'),
  ('human-fall-flat', 'Human: Fall Flat', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Puzzle','Co-op']::text[], 1, 2, 45, '2016', false, true, '7+', '/covers/human-fall-flat.avif', 'data:image/webp;base64,UklGRqQBAABXRUJQVlA4IJgBAACQCACdASoYACsAPu1iqE4ppaOiMBVdUTAdiWwAnTLKdBCtc9JpkA5dS2OakMOhZPhVifgql/D7En3Myco+7ag7Fpj+B6EErddi6b69AAD+m2ztLTmlugFjMzOgKhXGr47d0rcw6kVovQTz6ixdo1nJLrNDLDcAH7b1kxJtAhIeGwt5YqBxsV4+s6mc3Eb2bA7GK3LmiC28Gk/0RMs4gl2EJZ+MugZfRVEYt6sMC+yEOfBNhGU5Vv80HX2UZj6dxEoWjpXTqBGiEYiudaoh3z69IHUa3GHOjODW5V6+d4ndfgQ/kPTqMZ94o81lcNTaDauZ1qxQHsrQkw5L5bU2mHKT6P04kqvdWqQj1GPA8ZacJhg7F5MWj29BaMrBIHKWOKGtblQDHlYzt+lwh2YChL/Hf6bQCewl9rRQJ5t36+G8ThEvzjpepNcIHZlH9n3yvUZ6hvNfh4vdEyZW2shN8keJclkB4qWAU/BqdX0ww4NWZBzci0unxo+cLv45WbrdhQ3dLMaF66KHDTIehxfAeasb81Jo8b1CAAA=', 'official_art', 'Teka-teki fisika dengan kontrol yang kocak dan penuh tawa.', '#60A5FA'),
  ('party-animals', 'Party Animals', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Pesta']::text[], 1, 4, 30, '2023', false, true, '7+', '/covers/party-animals.avif', 'data:image/webp;base64,UklGRlABAABXRUJQVlA4IEQBAADQCACdASoYACsAPu1oqlAppaOiqrgMATAdiWwAnTlBUh5aZgd4lQNVXnqgH2VSGgYdLZ4YfG1phWM38geWCjMCxCVKocnboSywGqKb24AAAP7H0vDbjiGn2d910SU/WtO9vahmSvuWDlU7tbHaamfDOtS9+xcV1wVZbZmOxqrr446ZB54Jdkvh+TpuuabBiZbkqcExfrg4iG1RBdUlAQ49cfkMr0tHijj8vXx8EoPeYkpbXUzs/9xFZnEVOu+U/TsjrmR166q6ONRyaxou0lDAZKEGdQUyWvvpPoeC4fqUhtSJtj3/W0EzpVKI4Bljck86kmOVjvKsiX7b/G55vsgDykp1vV634VVelELOMiwbk9+jFlRmCf1XtQLQ3IxTh0Y5o43GsgHZ9tvErr/qkJdBj9ZWJWwBbt/wH+feRCtnpTCEAAA=', 'official_art', 'Perkelahian hewan menggemaskan dengan fisika yang kocak.', '#FF8FB8'),
  ('gang-beasts', 'Gang Beasts', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Pesta']::text[], 1, 4, 30, '2017', false, true, '7+', '/covers/gang-beasts.avif', 'data:image/webp;base64,UklGRsYBAABXRUJQVlA4ILoBAADQCQCdASoYACsAPu1sqE+ppiOiMBVYATAdiWwArDL+VZuzHPY6aTvPE+maXFRDxwi2tJWcWi8QvQGuDP3yqT5UHEpBEEpQ4U4ZH8fTz8phK/b3kM7OUQAA/u/EYw4WZQzTCncsmKdGQwtsqSYHwxKg5HV9WSteDuQVI+aVoJyg4yhWLdBMSWZO5sSaAO/YHnkVncZp4Tn595Gxjo47pMhvfganFliztgEsR+qW81t/pNk6C2niU7imrbHvlE+ePb/5zTGb96PyINeaVOHDlNJLQFHWUfJx3ssBnQznUJKMZtFmJyy1wXDaZSV1MlIojLYdlif5Ypmbmm3Xf463LZitHOep6bEPYilqEzo6an8L10W4cUMVYbUhvE9Er1kdqDL57SumPiQiYYitrYBC1ijkEgEvaqyJf2p8Xq0J3mW3okOgzwQ1u6iz+IWrlWQeWfTx0AhY/74xLJvbtFC3UjMlMLHZkWm2n+Ky9MK/c/+n0D6k6F5M/Un1OVAZYB14OdNZ9LZL0PIWdWMp+vigpFGYqMS/WIbm7r5hwbRJO8kQYPahgpuPMBRpONRmM7vZPGgQVVTQlf7cgAAA', 'official_art', 'Perkelahian karakter lentur yang sulit dikendalikan dan mengundang tawa.', '#F43F5E'),
  ('rocket-league', 'Rocket League', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Olahraga','Balap']::text[], 1, 4, 25, '2015', false, true, '3+', '/covers/rocket-league.avif', 'data:image/webp;base64,UklGRr4BAABXRUJQVlA4ILIBAAAwBwCdASoYACsAPu1uq1EppqOiqrgKATAdiWgAuwHc+X8HNBba2BQHwJzyRWDgGF8leABDW5+Fg+83+CMRf/s1IAAA/u6T2q+QKQGpVpSXPQ6LchGiypKIfBvE1NECSncFYzsdnLIw6a4b8IgR695/HDBMjNOXlIqTn3NgtQOUCSxRxxBBxdDTo3wdiU3qBL7ZHxhkmjNDHXrPlYOIZ34tnO6jtoZ/mp024FfQIouL/AyelcTiS0go08CPEaAJZgL2oLDPFPSQnNTm3LdPo+lSYmZbJTX4JEG61QoRoRCBFJB8fjT9DfTZcg0cGu5PnmMlaat66RKBoC4nTRi02kzVWd7H4IwGh6V612tl9rqIRezmjgYOMlq7zJTgN24t/fvr0CuN6ISTXamlyuy0TBT2gyn2/N3MZ0p7a98H/XVDBlxm8h+d1RAkGX4giqEwy/LmGsvt3rg4vwNiYM6QY0TECw95Mf2+91WiY/s5JGkSVaf5UcbHLJhdXcDXUM2TXJuC8o7r4g9tRq+R2KRs1DCNfoH13oMf3Mhvb5Fjo/4Ur1c1h0Va5/BKpIPOovEDNAAAAA==', 'official_art', 'Sepak bola dengan mobil, tersedia mode layar terbagi dan online.', '#3B82F6'),
  ('brawlhalla', 'Brawlhalla', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Fighting','Pesta']::text[], 1, 4, 20, '2017', false, true, '7+', '/covers/brawlhalla.avif', 'data:image/webp;base64,UklGRqoBAABXRUJQVlA4IJ4BAABwCQCdASoYACsAPu1qrVEppaQiqrgKATAdiWwAnTLLpJ4qzd2Fk6ubV9QG2U54rTHfQA6XBfryVxnAXUXJkzbRh1ZP61cvNlmLu71FtZdk7NbnTgAA9bJ6G6sFXb8gcivRVToVc1nZPbi/ZcpPAuhc0H9TY/tjtWbjVJPHtwyC73VaGAY578eP33m8pOJ4fisvP7It5APlVcckeIm3Ccqc0YjxjNwDQ8PayVKQsiIBx3nkPgFkZY6anjnvw07TLGFzKFODHc58RUfKoWj1PlF1mdLP4v/YqA8eBf+rnSBmfrPkHe/Y3xLMRF7ebqZp2lQvp8cPmz453zV+Kr47ueUArbTmf4r9x5RLgv0+M5nreiL2nTscWRCo/FIrT/uh3udFNKpBym+2El7DhEjX0QvsnS75kaXE4uL7ck3XOusr0u4m/Cuzqihx/wHRIg1XgGwOKRVv3S5pjzs5lRfWNM4yt++Sc5RfFPfM3WTWLri5Q259U3EfIKz/Hrfxtcz9T2xw2Js/OAkG+MEBhiH62sNOcZ/Q0njgr7AyGwyhAAA=', 'official_art', 'Platform fighter gratis dengan banyak karakter dan pertandingan cepat.', '#06B6D4'),
  ('crash-team-racing', 'Crash Team Racing Nitro-Fueled', 'PS4', ARRAY['PS4']::text[], ARRAY['Balap Kart']::text[], 1, 4, 30, '2019', false, true, '3+', '/covers/crash-team-racing.avif', 'data:image/webp;base64,UklGRuIBAABXRUJQVlA4INYBAACwCgCdASoYACsAPu1orFCppaQiqqgBMB2JbACdMoR+N7X5glYa4kUSwd6gNuB5gPOm0yXlgPh3/2DBBW9oRvdjaTsaEw6YkmIFn2FnjDc9Rh31N3XIKB+VSrzpyKRsAP6de2ETC9LtwBkGbCU5pHM59JaihGF64CZlO7mm502KDVTMZcZ5KaI/+Rj7dqryFrERvHicf/9Lgn70Elf1yinpnV9S3aXN7ygQWhsNjG+TTqkCC33UadspCQij8U4+dnbrBK/LsAHYirDxcKubG1YCORSbySu8I/7Otkd2dXeeqRpyBmkINIh3jidQ4fmj74k/bc6crz8QRHTOZ8gysX45yyuGrotzoWD3D6fnIGT35IjGCaL7hyh/MSpGxZFT+oPeXgKhGCl1iqWsycuthgGHmziT7y/4ITow50eZjN0Hxtvub0GuQYy0WfdAirCi6KndLEhC3LZxuEJrCTQ7zS+kbX5CNA9lsX2taP3CyP2ZhFVhs76+asjyzxbd3UaSmpY6O2wSAy/Z8zMvCanRg0xDPJVgSislpNvdAxBu6o9e0axUwEvHvyM03badH8pgTOfDf5wpSBasPCzQ4mNlM4QMfVjY4AJL3bnkXoRCwNMnrwWJ4AAAAA==', 'official_art', 'Balap kart bersama Crash Bandicoot dengan layar terbagi empat.', '#EA580C'),
  ('lego-star-wars', 'LEGO Star Wars: The Skywalker Saga', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Aksi','Petualangan']::text[], 1, 2, 60, '2022', false, true, '7+', '/covers/lego-star-wars.avif', 'data:image/webp;base64,UklGRhYCAABXRUJQVlA4IAoCAABwCQCdASoYACsAPu1iqE2ppaOiMAgBMB2JbACdM09+XYANftVp3gy1vsGMyZrF/b6gWRzp9705SD7y3kQNcvPr6D3ZwVAa0wY2l/ZVjGvoEpMNaMwA/uRXvpkdWuLvUgMLEkZCd9vSNJCiftB0uFdr+iWXL/d0aP0F1fIx/gMjFm/9L/NYHyNe59+gBEOfglVFmi3FLw1YiS6cQpMQH7cAmMjDSGmLQJbv+eTWlGnKb1jZ2WYTcnFF3H/+faMXp8qg4Z8rGA4NgPUNz/bLKdT/n8T+dtdA33/9HDz7T76063AXck6PPd66Yr6NR4t8iN3VCkdJwmjfww9mgsN1vUrNXUtiHs0h99r5Dg1V4+aMMtWJpUpJCqXDy9wPvVPfn4n3nnLu9AfGJlfyBnkFdto11ymnN1WBAKa9flUOqeTLoTCGnWaeeG4uTzWoeDMk2JnLvapuz5qGZQnL/m+aiEblRpnv/GKtNK3pgbLogGfqdOeJQqB8UUwlHA7cw/USUBAMv5BvQ1yorQ2a/vFzBXi3Fk3mfQSHwrIRiePlm/tUx6gxLYT/oGxWLbdNpZK8St+W7y9JWiL0bppxRnHx2ZW2y4M871d6AI0wjOb/1n695mt6a10/hq/0O11H74LCsUNtYPO+7LVaHOrLk/5UNHGEw/m0dNOEgh9sfeY1vfobY/g/8LEwIN2AAAA=', 'official_art', 'Menjelajahi sembilan film utama Star Wars dalam gaya LEGO dengan co-op.', '#FACC15'),
  ('stardew-valley', 'Stardew Valley', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Simulasi','Co-op']::text[], 1, 4, 60, '2016', false, true, '7+', '/covers/stardew-valley.avif', 'data:image/webp;base64,UklGRpQBAABXRUJQVlA4IIgBAABQCQCdASoYACsAPu1mqU6ppaOiKqwBMB2JbACxHw43p7tx5EnHO4zHKq+rPnqtMA3lP/KvqoligzJ3pIoBC4nR0kIHOaEa/nWrh261VhWHqJc8AAD+9E5I3EJ/UIm5aLU3g1dXmiz06OQRdIaiNIKjr/7zjfTX+oD9Zphpf7OTlEy7+bbiIkR+XH7oX/sJxVGUPFD8FgnX2tV16u9n4gDXhNEb/WP+f/fcVNIuY4E+zTQMqBBIQENizfXgbcw1FH7iHGbDFXun7ICBFOBdFNM+QGP38IdDa+j1DxiLo40yOD72u+cVDg1N6HmGiw8DH6wZkbku9ZBQazMApZFcufN6XGO2vrUNH/plUhgttFjvsFdML8nr3ZiuvUAD4c9jm52uPx9DSjGjP6T/8ygswwGp9BcDXQHjQXfsEFjL8NNAj23Gtfh2ZR2YXaCxRakzpbgJcPCTlJWQ+DRntePCMD6F73eIWrA2qCcN6Bqx+Gx8SOPku0K+wCdBaDO7AESfKoXafygmU9ugAA==', 'official_art', 'Mengelola ladang dan kehidupan desa bersama hingga empat pemain.', '#10B981'),
  ('astro-bot', 'Astro Bot', 'PS5', ARRAY['PS5']::text[], ARRAY['Platformer']::text[], 1, 1, 45, '2024', false, false, '7+', '/covers/astro-bot.avif', 'data:image/webp;base64,UklGRtgBAABXRUJQVlA4IMwBAACQCQCdASoYACsAPu1srFEppaQiqrgKATAdiWwAnTMS+ZkkfBQAYU7ple8if7JgyyQJm4pqBdpYhUyBBIQOZecBWMdAwWv+JPqVDL+LY1EcLMyTEOKAAP72iEhhFRCyzN7v1948KEGQfJ5vLrKr0n/OLg8FCtBQ085Xy9ZyNk9Dh5TUGT76px8JBbAzkIhI835cJJ6TengTkubN8UKoZPoW1cPqDA8lRoR9TyrqZKZV+02W92jf39zGh+pQH6bjhbQ1JA73K9DxszlrmcUTsvt1ngbHsKixDYb70/eN2gu/YSVTFQEmRvSuIb7hwk2zgTSe1IswPEqBij0q+TR6DjQeL6CjWneMaiwSxRFp50zMyBLILmkDdpExkPcx9/YSGpHVIWYu654EoV2Y+kq9OdCEyh01WZbgxr/1wWpncK5hFw3c9scVM4p14MWdpvlobc/XckQdRVs1QFnTL/sHS0wKoSA5DeKrvzba9gEBUPHoqtxuhaPAeS3l0hteC6rMdSGvAj3tPQlzWJFXDI+vTdE4wXx1xuXn9qi/kO3IauS3GFPK6y3i5fCGLO6eZfmojcAq/8Ngyo5g3ngfPQ7xBg75i0BtS/8OaUAqAAAA', 'official_art', 'Platformer penuh kejutan yang memanfaatkan DualSense, dinobatkan Game of the Year 2024.', '#38BDF8'),
  ('spider-man-2', 'Marvel''s Spider-Man 2', 'PS5', ARRAY['PS5']::text[], ARRAY['Aksi','Petualangan']::text[], 1, 1, 60, '2023', false, false, '12+', '/covers/spider-man-2.avif', 'data:image/webp;base64,UklGRnwBAABXRUJQVlA4IHABAABwCACdASoYACsAPu1qrlCppaQipWzJMB2JbACdMsvAL7N5glTLkz3lBG4DVJxP8aGV3odM++A2exOlquKeD9Kl1UjBsCJXWarUD/BgAP72g8O2Ro0aeWqY0s3LmzKwqA8iPa2OqLHkRS1asOw65GheBmOl8rJzmocVhPzhgopMjJu5ygIRiWVsPlVM9mF7cgWv9zqHPm6hrXErxVeWpVAr/8XQeLphr+jb+l4+Lw4OoxZ+SHJZvb+GOGa0lRw/QprEB60hSil+Y8I5FWOYfsejbm6VSs4yzx6OUSG5FYQkfgpvxxGBMXCK7HPLHdsGAV3zOgfMB8wChT8ZQA2vDKLsyIZjNNWp2qcqe804pFAAarEAkcSwTaeXqIp/zf0BaKTctTFq7aS+WAERaK/iRo9MAKylS2a4UA9PnB4dqyz8v5NoChmCsWmuB8b6m4uMBYJpPfcx+KplgSa/k/IFqKTfFvhaUkEmXpunRkAlwQAAAA==', 'official_art', 'Ayunan jaring bersama Peter Parker dan Miles Morales di New York.', '#FF453A'),
  ('god-of-war-ragnarok', 'God of War Ragnarök', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Aksi','Petualangan']::text[], 1, 1, 60, '2022', false, false, '18+', '/covers/god-of-war-ragnarok.avif', 'data:image/webp;base64,UklGRjABAABXRUJQVlA4ICQBAACwBgCdASoYACsAPu1wrFKppiOipWsxMB2JZQDIIYzbM0OxrOCSrTb0UE6jn6LeaLYPVF8ctBvx2ZQ2c7SbhAD+8cvXnIscJtiXhzlPdWOcykE4VDryE6YmcxP474j8yK3bYWHMHPnK2sUMpjkqa39LiOdbiZ29IXVL7Ck47YAQcu/MyrCObNVjsPYbUMLL7CUoosqVrnG1RUDwNm5f9drnt4BWCB2xSwxo/Rs7rbiUxFySRyIKapZOyIJrS0p+teO5fADSF5dHlSbEtV8JbsBhGF0kqaIP+hw5CWFeFz1U35AlM1aumc5oodG4V1KxY3JOVQNAIZdTrCqhlpOixfGvh00yyFv913O8VL8+H6R7Jz2DyeCDhf6seQIpGIB5VpNVgAAA', 'official_art', 'Perjalanan Kratos dan Atreus di dunia mitologi Nordik.', '#0EA5E9'),
  ('ghost-of-yotei', 'Ghost of Yōtei', 'PS5', ARRAY['PS5']::text[], ARRAY['Aksi','Dunia Terbuka']::text[], 1, 1, 60, 'Okt 2025', false, false, '18+', '/covers/ghost-of-yotei.avif', 'data:image/webp;base64,UklGRrYBAABXRUJQVlA4IKoBAADwBwCdASoYACsAPu1mqE6ppaOiMBqoATAdiWYAs7NpJ0i4FAa7eyvbLzFGz8CJqaxeKb8bO90xKlvqVJElki/Jwi+sGcUKlAAA/uqi/lbjJK0t+VMUkbcbTDOKbcnJRQCqzNjMHZkDpobuipEXg/uJ1uQzn+Z8fz9dHCtrFLToJ0P90kLiPcrjglmJJ4Hnvj74PAUnGyhJ0qycPzrOZeX2KOkee6rQi8fPHypHV2l2pwBB/ii6lndLfuoJbZCG07xnodYh9o/d21SSsWcYVCuDtxLYY/JrEReHLVoxQn8IXVCe/0t05zPWfUZGizcEUvv3SqzSJxJUzbUCAgbcg3oqQ8ysQAWAZZar5AVWpVLgcTn0/qwh/cWhsX7anNdhufrf3pIIbV//Y8hkGkGpc3v8PT8jy82vixPkcmHUklVlrAfcxOMFPmz9lKi8iyWVpg0AvVCKvvJqWrZrhnQZOF36/ei0q1CAw4dz/RYMG/dVyXzzeKsfj+c+zbKg3xFM1Tgv7jvrzrV22exRCbGkq3SSVdk2NVlKqOEuXj1Npdb1Fdhdfc9ySTIAAAA=', 'official_art', 'Petualangan samurai di Jepang abad ke-17 dengan pertarungan pedang yang intens.', '#E11D48'),
  ('ghost-of-tsushima', 'Ghost of Tsushima Director''s Cut', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Aksi','Dunia Terbuka']::text[], 1, 1, 60, '2021', false, false, '18+', '/covers/ghost-of-tsushima.avif', 'data:image/webp;base64,UklGRnoBAABXRUJQVlA4IG4BAACwBwCdASoYACsAPu1srFGppaQipWzJMB2JYwDKBAgXQEqCGfeO9xPkYs0W9EEgISTDqOPF7cyFrHPQXIHjFr3opHxB08NAAP7qa6/jh2sv8kw0+y+kEGC4dgvsFkOkzcGtItASJ9ihzJgvH2iEkf7skE9nh3MyoydamIQr+WaE/4Syzpx1t44L8C9WC07yn15UTZJ3DY/rBeFt2aYFl83YfHf9pQpVxtl+PTsAA0e5Jhw9mi6QEo01MEr7snt0Wu2740fKnIFc6Mu4O/3O7XRn8QDW5JjhXddbMDKrCcT/MlBsdyp0HjMLF12g7rXqN9qt4jmHtWisulbNs+i/2RQ84F6FEqUQd37Fq4pUl2PQwibfdqyXXD3WadyLdjsgzxAJ0T5mxt0Igob96+HfDHMFraAD87p2Rg1k8BPbDJXdCl6uLX+ohrYq/Pqt7w3kRLd02ay0+FL1PKNA/c9bqXHUf0K+Htgfszb9HKK4AAA=', 'official_art', 'Samurai di Pulau Tsushima saat invasi Mongol.', '#DC2626'),
  ('elden-ring-nightreign', 'Elden Ring Nightreign', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Aksi','RPG']::text[], 1, 1, 50, '2025', false, false, '16+', '/covers/elden-ring-nightreign.avif', 'data:image/webp;base64,UklGRnwBAABXRUJQVlA4IHABAACQCACdASoYACsAPu1gp02ppaMiMAgBMB2JagC7ITh7afCdZtQV7/0HC0UBNn5yP1YnX6QDROO74Bsu02JdE4S3fsS7ieDGWFo8DdA6AAD+9CkokyMX7+/JJiso8fNakbRbJrzJjHqgiqzzkcrVYMz0OyQPJ6teenZ/p8AvqPzPjFJbBiZIrGIOAqlhxgB4GDLoBiILgsWXdICfOrl7LSH+vVKt5ZW8VNKEU6ZfehhmWyLALLX4bFQyKS7TMc3StJI8p53VuhXXNtSgBbhrRmYU5I8xMyF3fzTwZ1FjuizMI5MyxiPY4xQm2nRSVieUUncs03/f8G8VF3thribUsYqwfbMSJSIaa+48wzBzqZsECjObVF0HhhZ8plkwZzEjjCfPVZX6LIqGCcnc45Ny0lY9KC5WUTScf4QYQaxxWW+uR673CDfoCFc8/jS8UICYFKgoU6hsR9Nvs8f7WYrJ0uNMKTwLC62FmnTCwmZMahOAAA==', 'official_art', 'Versi bertahan hidup di dunia Elden Ring; co-op online hingga tiga pemain.', '#30D158'),
  ('black-myth-wukong', 'Black Myth: Wukong', 'PS5', ARRAY['PS5']::text[], ARRAY['Aksi','RPG']::text[], 1, 1, 60, '2024', false, false, '16+', '/covers/black-myth-wukong.avif', 'data:image/webp;base64,UklGRtgAAABXRUJQVlA4IMwAAACQBgCdASoYACsAPt1cpE2opSOiNUgBEBuJZwDPKzBLoA/P3lX+n2RQ6sLjTWRbA/Gw2RX8xnYm1ixavwvAAP7ouOz6jy9afrlvM3UoM4gNppShKOjbKMIBtF3D/XOT2MLh0q3w2qcneJ4Vziulm/DE4aNsRIWYac35SAz85cwiCsvWXyQ2sY2mp0lFrhMbpWD5JwCdjunFVQmj7JqHQ1l5YW/KqfOKAsY7rlwLnZ8o2J0idtpnFiUeyfHpYv1if2SQ052yXILqPhSgAAA=', 'official_art', 'Aksi RPG mitologi Tiongkok dengan pertarungan bos yang menantang.', '#FFD60A'),
  ('monster-hunter-wilds', 'Monster Hunter Wilds', 'PS5', ARRAY['PS5']::text[], ARRAY['Aksi','RPG']::text[], 1, 1, 60, '2025', false, false, '12+', '/covers/monster-hunter-wilds.avif', 'data:image/webp;base64,UklGRn4BAABXRUJQVlA4IHIBAADQBwCdASoYACsAPu1uq1EppqOiqrgKATAdiWgAnTlBVL5ZIdqyyT6y6r5LH7GXZX6Zs9AhfRhLccLoDQ8/vQLLYclKY2iqEAD+5Xz2V13G+MZ5BHcrwia5D/QR6/5rSvgIQhvnuX62NMpxuTVgf9tebkb+LESlBiLF91jHa2D+HIQC5bYVyTtr1FDaC0uCiKTpuTHUZnCST20BAAdJBgJ47d9lU/6zKVxbuTlmVSkK6Z8VwJEMcYeKvCiD524cV7fXYwoUqx3InxreYsJ5fJqW/JcDGADbTfeWSagXk/nk8+GOvAuh/FFHFAildGKsqBCsPqzxVGm4V8Igz+hvae0O6YQYbWxcO/vc2Qz/dLmzkStmw/EWvhsWOA4wvAq0vldrGtNEFyofmzcnWtQuoM5PXQm90nWEOaaSTsOfH+n7UMGusGym7+EBgF6grgNm14z/URFS9+8p3lIY5ZswfrpwwT/5GIn6Ua6aChxLUU9nhkAA', 'official_art', 'Berburu monster raksasa; co-op online hingga empat pemain.', '#26C485'),
  ('red-dead-redemption-2', 'Red Dead Redemption 2', 'PS4', ARRAY['PS4']::text[], ARRAY['Aksi','Dunia Terbuka']::text[], 1, 1, 60, '2018', false, false, '18+', '/covers/red-dead-redemption-2.avif', 'data:image/webp;base64,UklGRhYCAABXRUJQVlA4IAoCAAAwCgCdASoYACsAPu1mpk+ppSMiKqwBMB2JbACdMwACz7Xx8L0cADbUaGB1Lu85f8JgpbQUG3FRyvNQMKLKBEA+vdVCP1Kq5O7A8VzlnhkTtC5N78Le2en0UeAA/svu1mb6PgPAOwCP3/r6XHzr5l6R9ECXJjwVLdsgRHW/fz34gal3oJr5tsnQO4jdfPsg4b2nE4cvqLK2foUuN1yRn78PLKn/cYSC/HQHua6ISs6rIDeAv67b9qD5puD8syOay/Z3OqZzYMccSHY/HjWzXpNdd4m84iVNV1bS23iVwEPZ273x84e7jTlUdax9L1c0lTYV+w5LW+9EbQEVVr7K0z5qo4jVX2mDm0fy8UL1voDc24Cup61c52BN2zbNpdnJ0l27//LKi88XYs81bmnjX2kJwq3xDzv+AQKSgMlJM8//KMkoAwwoTMjRApRPng2cKx1gy8kKqbRAHh7dusn5csSUg7KVB1O9eAR1BTG0SjG2NRB+BSGQ+RHPJfLM7NfnvaYWIefJATVeCpGO4co5deGtitHRdDafF9eQAknKWjjBg8WdfBtc2W3EliP4/aWV5CL/uUnQVKkCh031CFIcfPlkwIr1nqWxnAIUriRBlBgTG7KIE1ytQCFJXYshLERyxvsr0nu1eWN8Rflni6hXlFY79oBzK0h8JljUGjHbedrgDuTiMzn2H/YAAAA=', 'official_art', 'Kisah koboi dengan dunia terbuka yang sangat detail.', '#DC2626'),
  ('gta-v', 'Grand Theft Auto V', 'PS4', ARRAY['PS4','PS5']::text[], ARRAY['Aksi','Dunia Terbuka']::text[], 1, 1, 60, '2013', false, false, '18+', '/covers/gta-v.avif', 'data:image/webp;base64,UklGRiICAABXRUJQVlA4IBYCAACQCQCdASoYACsAPu1eqk8ppKOiMBqoATAdiWgAnTL+sOnNbcDnx9MAUAI7zcQKghnXkBK4LTXK7ssD6naG5yxkLSaPw7BJpP9yYiyMgFvRcFpiGtgAAP1ocEQb+kR54w/jkzaVUl/gV2mO9GeZtnGXs0bLH04edTHqGlngDj8uHVi89UhzCO3FUpOu/PxeYaOFJduvtNI6Gufn2qMRRTzZwqVpOc97hEHPOF7Es0o0f0D9dc197xXUtr3BoWTZ/w8g2fMO9BHR2z4YhjRyog6k5OstjpCQe73rjUOu7WSA1jxxz9CaUMX2gbZHGGVWUNfITmbhsQvIDbcw/io7U1LRdW1uJkc/+TQR83nxdOriyUOdnlLhPu+vhHaY0baEX7u/Mlcth5bBhdKISZnVMzclBAIqpQ05xmuENrGjcHP1m/gxzMuVb6rZDCa4ZgwjTeMjywUSDJOW/Z6NpVZ5hgz1WHmju+WAnfXGFyTT+sU/K6slDYm/Ljbsm8pvSVqI7aBoChWpwAvo56ZonS6FGfwvU81A9zIH/HdRLa7MmevGleCzDXOvierudF4NlRDLXYYxGF3RA/BOtR8wpLvJnUWqDP9ZTJc+MyrZE+5nHWMAXfUAs6IjNTJjhwikyGp7PdaKliwJ6K0V/zPxe6/7u3/m6cijoT4RdyxpJTQk0hEppy3IOEXMqO5Q4eBO2IYCzO3MOqXAAAA=', 'official_art', 'Berkeliling Los Santos; edisi Enhanced tersedia khusus PS5.', '#1D1A2F'),
  ('the-last-of-us-part-i', 'The Last of Us Part I', 'PS5', ARRAY['PS5']::text[], ARRAY['Aksi','Bertahan Hidup']::text[], 1, 1, 60, '2022', false, false, '18+', '/covers/the-last-of-us-part-i.avif', 'data:image/webp;base64,UklGRkYBAABXRUJQVlA4IDoBAABQBwCdASoYACsAPu1qrFEppaQipWzJMB2JZACdM6m+Q+3jnNGUDLqbvSdHMde9W/vx/RXxLIzMC0+DaYW11QEGFUkAAP1ECMY2ddiW+exDSS8J95PPDhjCyviwSF2/BzFYWfWxu9xmotVKsEkmqSSs70bViHvttfScvikFyklCIn/3SMeDz2ddIIt8I4WXR4TN7QzAd5I0/INg4n5yjwTGl+LgbLREWwcO2VZ7KMsE1+Asy23oInwDUocpm6a+niJ6k3Rijj5XH/4iLzvrmNQEK+6sGAiji0MhCaYvUlYnc6PBF7wR2qvREuIysnBXYKph2CuwioQRg85TzS3Xlt5xbpSn14EePxO1LKfV1JCpbeY7FlNEn3fca4kssEkagzzrtVT/LSu58rUIqiEGwcmqlNC0/SveCQAAAA==', 'official_art', 'Perjalanan Joel dan Ellie dengan visual yang diperbarui untuk PS5.', '#16A34A'),
  ('clair-obscur-expedition-33', 'Clair Obscur: Expedition 33', 'PS5', ARRAY['PS5']::text[], ARRAY['RPG']::text[], 1, 1, 60, '2025', false, false, '16+', '/covers/clair-obscur-expedition-33.avif', 'data:image/webp;base64,UklGRkABAABXRUJQVlA4IDQBAACQBwCdASoYACsAPu1kqVEppSOiqrgMATAdiWMAxNwKFlmIfSkBGa6rd4jMFwvHtO50Nen2YwweuiFi/kt+lQzV2Mh5vMAA/vaPzqGQ7NC/n4Dv2+C5BlWitbxKsHv2DrDGOzgUF9g4GjW8SWezazpy7+vDiTx8Udy7pq9aBdw78YwYVnKgiIN9tulCdNwhFIWnmF72SBksEhUOqF+RbDKSdlXodI/b7RcIiJ51JSF9jssZROpoJ4XUauV8ISKxekT9N4YxsNbiYGxXCvhFE3SXn/QgWphZoouhATr3xluuhNwXYsIi2Hgi8O+pkhF5JD1WJO2njJVM6k0fhkCXau3pseV//vU+cDVB/geRjO72REKcLrNghan15UGJOD6EulkcSPrWkxZM7tfu2ZVrAYhfkFAAAA==', 'official_art', 'RPG berbasis giliran dengan nuansa visual Belle Époque yang khas.', '#A855F7'),
  ('battlefield-6', 'Battlefield 6', 'PS5', ARRAY['PS5']::text[], ARRAY['FPS']::text[], 1, 1, 45, 'Okt 2025', false, false, '18+', '/covers/battlefield-6.avif', 'data:image/webp;base64,UklGRjYBAABXRUJQVlA4ICoBAACQBgCdASoYACsAPu1wr1MppiQipWmZMB2JQBbCu8uIbXUxi9EWMRyfm6l61F+K0bRdOSU8i4Mns8AomFIAAP6y5BrlsSDI5yAaHWSoaVBxnMVGEc33IhJwaxa1PX+KFnxvnWMxpy1T4NgZ/rt/+YUXGc3+BjOlXOm2V33ELVTYLHWRtjMx/r7JH67MA5qUxt7lNaQoRhQol6NneBmBiFRVvQw/LK94HbW4yD0O88iufE0KpI7UhQELbPDC3X+BZnsVB8KL4MyGKLEoh/sdl53zzSMWQ9jGcdU5TgVW5fpeJZHTOSmQxXyGswGMygjekhwOO1xxmvpIr3OXnaaExT3yNhHZXkcZtxWkh0YcEbjge5R5zmiUOMlTZeq7Hb8CD4JHmyF+QlY4wAAA', 'official_art', 'Penembak perang skala besar; mode multiplayer berjalan online.', '#0284C7'),
  ('catan', 'Catan', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Strategi','Dagang']::text[], 3, 4, 75, null, false, false, '10+', '/covers/catan.avif', 'data:image/webp;base64,UklGRvoAAABXRUJQVlA4IO4AAACQBQCdASoYACsAPulgp02pJaOiNVgIASAdCWwAqS1BU94nfdHHEFPgDj+am94N98SfNgTlEADb1KkJvt0eQXXryi7LU/MT9b2NdjZFuW8FOWoKKkst4cQbGce5qddI3OvPqEB35MJhsan+fLCF8dQMXbjDjlUN9lXSAFHJIOCC6snx7JcUVDFM81y9Q/9ZdzZf9XBEi3mHopVQupPiRFTuAGLLekJ5oWssSNkPkdbfd3rt+Rzh7LxdLSBw6e2VOcvo7UjGwupDBv2IOAFm80Q2bTUERZrs6bgOg5TdPJYQcYmrDaBpZvq9s2TVi1AA', 'typography', 'Bangun jalan dan permukiman, lalu tukar sumber daya sebelum pulau penuh.', '#FF5A3C'),
  ('uno', 'UNO', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Kartu','Pesta']::text[], 2, 10, 25, null, false, false, '7+', '/covers/uno.avif', 'data:image/webp;base64,UklGRvAAAABXRUJQVlA4IOQAAAAQBgCdASoYACsAPu1gq02ppSQiMBqqqTAdiWwAqS1BVX3zDJw0oiW5JFE6fDW676FHZAq/IUx2moAA/sNBLr8jXjWi86QB147BcqxpbWZvEbpuoC7jc1b6+ivM9RW9iJlxddoawZaJ/xJZAqC54IS16sJMFCLM8V5mzwHv0ctoZlZkonJTLuZLVm02XiAJiCgPuK2IOHCm+ReQE7TulyZirJV35X4Yhnd+wXtVYtgzLVw+K1ZcS5o0f5b0Nc8Y1oHtAzR3/p+hZZZtZtGHNDbrkvB1ql1KQGS73Bk+dTybnoAAAAA=', 'typography', 'Permainan kartu cepat yang mudah dipelajari dan penuh kejutan.', '#FFC93C'),
  ('monopoly', 'Monopoly', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Strategi','Keluarga']::text[], 2, 8, 120, null, false, false, '8+', '/covers/monopoly.avif', 'data:image/webp;base64,UklGRv4AAABXRUJQVlA4IPIAAABQBgCdASoYACsAPt1YpE2opSOiOrZoARAbiWwAnTMExmBku8yleB7kCrasFLG55aT2gF4zNyEBvRCrAADd5n1cg7E3CA9vNKqItJpCHapfbswfrfgXrVwJ/I58wXbB6Jx73RE0V2mB6rjyIEDnC4q8jTvTrBNeIg1ShObjkmGMZ/1ECFE14rIH67A9iloBY3A+hWbbbyDDFm4xDSSAiczAjT5FwCwweVZ+FDQkpfwFcyyQp30OHh0vAfyc/chm989tSl/KqRkxDjPOJ0FBYPLDmkN+h1hgfI6yaxH00CqItDfaUmnNhUFL9UK7rZz0eAAAAA==', 'typography', 'Kumpulkan properti dan tagih sewa hingga lawan kehabisan uang.', '#19B5A5'),
  ('codenames', 'Codenames', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Kata','Tim']::text[], 4, 8, 20, null, false, false, '10+', '/covers/codenames.avif', 'data:image/webp;base64,UklGRgIBAABXRUJQVlA4IPYAAACQBgCdASoYACsAPu1mqE2ppaQiKq35MB2JbACdOUE6VPGY5WhWeiI1+X/K4d34W92Eyi7+JOPBZsPDghouAP4lDjwwkPCV+ONS8uuWuWOH2/+BxLyEwgvzgPNbewU5glwD0anvvYJ3Upl7GMMIvnhLCm/KYS+fLoJiwOJ8xVOLiSfcfeNoyEDloRVVG2mOVTxewZ1t/EvaFsrwn5XfrPIKIh4onIv6S42VlHa7nfFBtuvMWtx95Ez8XWYTi98ux9r5wtF1fyT/0gIPCpdp73bSgLT4qP77yPvvUbHsUgYTfqdbYMCVBemI+q3byft3NjsLB5wAAAA=', 'typography', 'Dua tim menebak kata rahasia lewat satu petunjuk singkat.', '#3B4BDB'),
  ('exploding-kittens', 'Exploding Kittens', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Kartu','Pesta']::text[], 2, 5, 15, null, false, false, '7+', '/covers/exploding-kittens.avif', 'data:image/webp;base64,UklGRgoBAABXRUJQVlA4IP4AAADQBQCdASoYACsAPu1srVIppaQipWsxMB2JaADGfdwLebJg/AnCU8ja7gXIOaLyRcW+Slq8B8GAAP6K+dKgvfR+5PgE6YlpajPTEWkUL9T50aCfVl+X4vRH1lrng5VZrgchpeirV9Ef02ku94iaSt/Svf29hYqzFXUzI2MOq2zSaXwUnp4y10qUIB6HwcSENYG1Z4dB1yTFx6Qmy5+IijyXHYe5wmpfgMcDJHkkr4xO7cx371lPTtjUSVttfGqiuMJw720BHqG0AGg5s6Ze6hK/PYDSMKRwDnU0g7fJh/ysDlmFW4Ngq/2gz2CvVw8c0q/cC/dkXl0rXXRusAAAAA==', 'typography', 'Tarik kartu dan hindari kucing meledak dengan kartu penjinak.', '#FF8FB8'),
  ('splendor', 'Splendor', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Strategi']::text[], 2, 4, 30, null, false, false, '10+', '/covers/splendor.avif', 'data:image/webp;base64,UklGRhgBAABXRUJQVlA4IAwBAACQBgCdASoYACsAPu1sr1IppaQiqrgIATAdiWwAnTmN1yjwAcngVniOghxANEW1UbYYQVOR3RoR7oC8IU4wAP4lCaoYbvPwzvMh+DZ5AAImIKWPAZrog1rQwZuegrCZWuAYv3qR1lvZKHLfT97CtcVDyggDFLbWfW7dlYc5Mwu4Z0WQknCDVYcfSqv9qVcS+s9CCxL0lzC41xZkUC8MHOpoSuUnYX+8+Pdv5XUCq4P945U5tInwLoZCbpf69PrDAm4+BAb4OJDIkC38vLzgwN/eVmMavS0kfOZI5h0TgwL9wnaOFUmyCIki7uvCd5H6nvQTFgoSRoNg1BFByfSl9IU3E36kJ6b47u77AAAA', 'typography', 'Kumpulkan permata dan bangun jaringan pedagang.', '#3B4BDB'),
  ('jenga', 'Jenga', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Keterampilan']::text[], 2, 8, 15, null, false, false, '6+', '/covers/jenga.avif', 'data:image/webp;base64,UklGRvQAAABXRUJQVlA4IOgAAAAwBQCdASoYACsAPu1irE2ppaSiMBqqqTAdiWwAnTNaREgBK3mJwWDPcotgchlERkMawADb1Hz9G0DHz0aqCx7ub9OWd2VjVOKvXYvGyUP8b7CmnNcEvYepRv8wMC4jfeUprIGAXxmP2tZqewy534Rl8el/WiANhtzYxTE6KhV3sEvw3kWG39leX7XH1lP/92uWsgpJ5ZWr/PIiVt/NNoYh9874SGMdJv7leVJukYP7BfMm+OcusbbnJyuHSCed/R5p14b8jxNPO6x0Q+uw1ZionnXqQpD6pU3NrAHnVbzP9d6JigzAAAAA', 'typography', 'Tarik balok satu per satu tanpa meruntuhkan menara.', '#D97706'),
  ('ultimate-werewolf', 'Ultimate Werewolf', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Deduksi Sosial']::text[], 5, 15, 35, null, false, false, '12+', '/covers/ultimate-werewolf.avif', 'data:image/webp;base64,UklGRigBAABXRUJQVlA4IBwBAACQBwCdASoYACsAPu1wr1MppiQipWmZMB2JbACdMzRJJ7MngDeTn0FWsBsmewfqXTEMVsU9SW8C+1Ev3xI2kOI7K9mheoAA/UlxDYTzz7tghUOQxAjelaDqyt0JVwnb7oQumL8dJ2qfY6LEVok4K//x4eKhCWGSIbVABr9JXO68E1T+vg33DfmLT3aDnuUn3/Q+V2LvrzOVPvp5L5/SaTewXLbwHXLdiUW2KWgGJt+9devmX97rnCsYyS84mpuNCEYGTohjzooydpVKM1uq7sWHFhwm+ms6iBnW9ac/6N0Lv+WDCSO5qUn+ArJVvu3+kaCUYhH/EL8pQGhNCIVy5FiklioBA2BvYsH3w7dKFh6nseAP3UfbjBSDmawAAA==', 'typography', 'Warga desa mencari serigala yang menyamar di antara mereka.', '#7C3AED'),
  ('ticket-to-ride', 'Ticket to Ride', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Strategi','Keluarga']::text[], 2, 5, 50, null, false, false, '8+', '/covers/ticket-to-ride.avif', 'data:image/webp;base64,UklGRkYBAABXRUJQVlA4IDoBAADQBwCdASoYACsAPu1wrlMppiQipWmZMB2JbACsOUFTXgFSASyTvLxX0e6sSqQFF8nrIDk04RTpsTnLZY/1WHresG+XH6AG6AD9TBf5Lim8egX1VQIawYdCYPWTQx3xEYoe54MSL9HEYaP131BNY20fG12IhipT3C3I1KzgdaqaDjD40tZa8KnhZf5ZlLZgTR62b5+kGMHre/OWqwr4uXkgIDexcBasNQ78iXlxoaJOtRMlI1pr64C1F8rwwzlrc2XVQfpA9ii4Nn/MFoqvPW/mknnZqgcRdgAlw5jYaYCWpoOP5CA0K+kMDsWNu5X8n9bsm3+Z2mK99hTHW6ODBPyE+8q3Fub9+g/2dceTUF9E+OVztKFR2tTTQsKm5avN0tS7nE7Oonldqy2QsnAT9ZJ7sdU3QoS/r1YAAA==', 'typography', 'Bangun jalur kereta antar kota untuk menyelesaikan rute.', '#2563EB'),
  ('carcassonne', 'Carcassonne', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Strategi','Ubin']::text[], 2, 5, 35, null, false, false, '7+', '/covers/carcassonne.avif', 'data:image/webp;base64,UklGRvgAAABXRUJQVlA4IOwAAABwBgCdASoYACsAPuVcpk2pJSOiOrM4ASAciWwAnTNaOZ+ZtQAyQDebSI0L2lxq1xt7NBIIhK3KR4o1JrAAyvIFulSrHU74NVrUn7lx+DKD0J+Laqy3JVr431BiB/9qtFDj0jtfs7Ru4FEwYb8UaBfriyEa5zOFoWGtj/oxqhJN0zUYsz24DexshQpP8MB1VHeU2l6bbTlfAFN37jaclhUjhKjf1mr+kkH9Hk0VbAiGwGQE7lLvcGROigBSmsqc0dG8/h7VRWqkHsCvlH26LbDcBkAUXJJhplrRCAH6XqiFJo1u4uuaX8bJQJTQAA==', 'typography', 'Susun ubin untuk membangun kota, jalan, dan ladang.', '#0EA5E9'),
  ('dixit', 'Dixit', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Bercerita','Kreatif']::text[], 3, 6, 30, null, false, false, '8+', '/covers/dixit.avif', 'data:image/webp;base64,UklGRggBAABXRUJQVlA4IPwAAAAwBgCdASoYACsAPu1yrVGppyQiqrgIATAdiWwAnTMEw+EMWyQFX/wQKRNZhb5DyscxFPmU711VVJQAAPqEFpeXhZXQgG0BP3qzUjFkdx2RAWnqMjIO0zxuE/athQkGFU3hB+PX+pDf8mESddCe3AJZRwX6i/GAxeRnolpaTpcn/eVqpPRRmB5Wk6T2rifkjTFKF4T7W6fzG2Bfr6XI4utzNvLLUY+eQbwje1u1r/aq4ArwRaTHQROnSQZkTWv7/3bGhPn728S+33yXQ10Aby79ukkOMAJ38g8QCEzx3D+Dkb11CcS85t9vv6pK7KsrN8pP2uGnPkQDuOwAAAA=', 'typography', 'Tebak kartu bergambar lewat petunjuk yang imajinatif.', '#9333EA'),
  ('pandemic', 'Pandemic', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Kooperatif']::text[], 2, 4, 50, null, false, false, '8+', '/covers/pandemic.avif', 'data:image/webp;base64,UklGRv4AAABXRUJQVlA4IPIAAABQBgCdASoYACsAPuliqU2pJaQiKq35IB0JbACzuY27sIUQPigxFcrzrlmExq2DtJdVIk4q13kabxUuNgD6hEjY/KAfGxI5dDryrDxXAQtP40wLgjEvePfavk7zjoTqa0Eus6NzmtzF4Vk3l+MIs8d4SkUy3bQrgCta0es5ONHh30/YkmMcJzgz++HEte6X8UhFmGJnkt6f40/Tn2qaatx3I8SKLeZL3xlPLrG3icyLlR6poBhgxoJewrM/FeSNSGqc9LX0QGi1RdTTvKGLl2cdcpnSbBZqr8GogPrgDoZWgKx16JH1CCgiYFV5Fhd/0ngAAA==', 'typography', 'Bekerja sama menghentikan penyebaran wabah di seluruh dunia.', '#0D9488'),
  ('cluedo', 'Cluedo', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Deduksi']::text[], 3, 6, 45, null, false, false, '8+', '/covers/cluedo.avif', 'data:image/webp;base64,UklGRg4BAABXRUJQVlA4IAIBAAAQBwCdASoYACsAPu1uqk+ppqOiKrgMATAdiWwAnTOOf4pID3HvAAkhfqkj86uhCYRK38bYJmUKrqRIttxrxZRboAD+g4NoAweXQGKgOuBdlxM/GvOFtGvDX6PmPbZpknoeKb22xrljHdg4E/qLmbht4NdL0I/COxpCCD2G7QxNidvMUyhhc1PAfBTTp3uu36b+boO8aS+n9tHv/y7+0WTSW3cEF0MBEUn2sr8YRQSSbGEjJuD4E0drgqqqufZJVON9b3ZS43AvoGuOIY/sy8f+nsoRicJFqdetQUDttg3KgS0B6NeG8i/d9+yDxNU8YrRKWjsB/Zskf8D3+G1FO7n54AA=', 'typography', 'Ungkap pelaku, senjata, dan lokasi kejadian lewat penyelidikan.', '#B91C1C'),
  ('taboo', 'Taboo', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Kata','Tim']::text[], 4, 10, 30, null, false, false, '12+', '/covers/taboo.avif', 'data:image/webp;base64,UklGRuAAAABXRUJQVlA4INQAAAAwBQCdASoYACsAPuVco02pJSMiNVgMASAciWoAnQGL9I9V6Vd4HKiYwxnnUly10gSqMADd5ru696E3ko3MdqLqdXDtoVgooODzYC0K4J+5C7T5VeR9QO4NIASErHX6xufd+N39NSYok2y31vz6V3yzDiDgPg4qO2l7uic0/Tn2ng4pCvMeD7N/XaJgulFC3s24u12jOHV2T5gcUO5q6oBrVFk16zf2V4l/M5yr3iPHJXUhg36/VEJXYgZalT25I7aUPXkw+jE2TgWwuSPeu0qy64AAAA==', 'typography', 'Jelaskan kata tanpa menyebut kata terlarang di kartu.', '#EC4899'),
  ('azul', 'Azul', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Abstrak','Keluarga']::text[], 2, 4, 35, null, false, false, '8+', '/covers/azul.avif', 'data:image/webp;base64,UklGRvYAAABXRUJQVlA4IOoAAACQBQCdASoYACsAPuFaqU2opSQiNVgMARAcCWwAnTMS+1+qp4AHKiKrGIrUZkeLsJV8Dmlk4ADK7G7y583LujGfJt4XYpVnZqeghbER9pMn4pY6gU1t9Lt/wWliini+FadHewvyR/7lm3sUPBW1M57vMzG4+qugwA9hoKqHI3A+hmNscRnLmXlhNGb3pYn0wXUx3wsQHlmYgEruu6BxsDHSO+y8J+R32881tTocD0aXYn81o0ayJTBVf2mANPqZGhClC6alb0nyJA1ZPvRhp8HYIbfLcQR0xLbotpvft1p26G3RdOK7P6aYAAA=', 'typography', 'Susun ubin berwarna menjadi pola yang bernilai tinggi.', '#0EA5E9'),
  ('kingdomino', 'Kingdomino', 'BOARD', ARRAY['BOARD']::text[], ARRAY['Keluarga','Ubin']::text[], 2, 4, 18, null, false, false, '8+', '/covers/kingdomino.avif', 'data:image/webp;base64,UklGRuoAAABXRUJQVlA4IN4AAACQBQCdASoYACsAPuFYqE2opSQiNVgMARAcCWwAs4GMdpHEIUifK7/eliUOm9TpQHZaNgdUIADyLsIHQZYee7RrTf2TfbwlJxx8gLABOkwlYN1aRrAn8c+Mm8XbUKG913DnYrZEhjJHg+3xY59K8DSYe4KyJMdtQPX7foD6FdnSEeZnsWyKSM1kChTfpPCzSCh0xUanI53w9yHGe76ydXUXTHOC/GVnKQet+C5SNK0+4SbjUb2jvtUkIHeLTlODSiNBvn2G60OxAn0kNNNAI6PrXNowKW3ZInA6XMgAAAA=', 'typography', 'Susun kerajaan dari ubin domino dalam permainan singkat.', '#16A34A')
on conflict (slug) do update set
  title = excluded.title,
  platform = excluded.platform,
  platforms = excluded.platforms,
  genre = excluded.genre,
  players_min = excluded.players_min,
  players_max = excluded.players_max,
  duration_min = excluded.duration_min,
  released_at = excluded.released_at,
  is_new = excluded.is_new,
  local_coop = excluded.local_coop,
  age_rating = excluded.age_rating,
  cover_url = excluded.cover_url,
  blur = excluded.blur,
  cover_mode = excluded.cover_mode,
  blurb = excluded.blurb,
  accent = excluded.accent;

-- Sync station_games mappings
with desired(station_slug, game_slug) as (
  values
    ('st-1', 'fc-27'),
    ('st-1', 'efootball'),
    ('st-1', 'gran-turismo-7'),
    ('st-1', 'street-fighter-6'),
    ('st-1', 'it-takes-two'),
    ('st-1', 'overcooked-2'),
    ('st-1', 'minecraft'),
    ('st-1', 'party-animals'),
    ('st-1', 'gta-v'),
    ('st-2', 'fc-27'),
    ('st-2', 'efootball'),
    ('st-2', 'mk-11-ultimate'),
    ('st-2', 'tekken-7'),
    ('st-2', 'a-way-out'),
    ('st-2', 'sackboy'),
    ('st-2', 'rocket-league'),
    ('st-2', 'crash-team-racing'),
    ('st-2', 'red-dead-redemption-2'),
    ('st-3', 'fc-27'),
    ('st-3', 'efootball'),
    ('st-3', 'street-fighter-6'),
    ('st-3', 'it-takes-two'),
    ('st-3', 'overcooked-2'),
    ('st-3', 'rayman-legends'),
    ('st-3', 'cuphead'),
    ('st-3', 'gang-beasts'),
    ('st-3', 'god-of-war-ragnarok'),
    ('st-4', 'fc-27'),
    ('st-4', 'efootball'),
    ('st-4', 'gran-turismo-7'),
    ('st-4', 'mk-11-ultimate'),
    ('st-4', 'minecraft'),
    ('st-4', 'human-fall-flat'),
    ('st-4', 'brawlhalla'),
    ('st-4', 'lego-star-wars'),
    ('st-4', 'ghost-of-tsushima'),
    ('st-5', 'efootball'),
    ('st-5', 'street-fighter-6'),
    ('st-5', 'tekken-7'),
    ('st-5', 'it-takes-two'),
    ('st-5', 'a-way-out'),
    ('st-5', 'overcooked-2'),
    ('st-5', 'party-animals'),
    ('st-5', 'stardew-valley'),
    ('st-5', 'gta-v'),
    ('st-6', 'fc-27'),
    ('st-6', 'efootball'),
    ('st-6', 'gran-turismo-7'),
    ('st-6', 'sackboy'),
    ('st-6', 'minecraft'),
    ('st-6', 'cuphead'),
    ('st-6', 'rocket-league'),
    ('st-6', 'crash-team-racing'),
    ('st-6', 'elden-ring-nightreign'),
    ('st-7', 'fc-27'),
    ('st-7', 'efootball'),
    ('st-7', 'street-fighter-6'),
    ('st-7', 'mk-11-ultimate'),
    ('st-7', 'overcooked-2'),
    ('st-7', 'rayman-legends'),
    ('st-7', 'gang-beasts'),
    ('st-7', 'brawlhalla'),
    ('st-7', 'red-dead-redemption-2'),
    ('st-8', 'fc-27'),
    ('st-8', 'efootball'),
    ('st-8', 'tekken-7'),
    ('st-8', 'it-takes-two'),
    ('st-8', 'minecraft'),
    ('st-8', 'human-fall-flat'),
    ('st-8', 'party-animals'),
    ('st-8', 'lego-star-wars'),
    ('st-8', 'god-of-war-ragnarok'),
    ('st-9', 'efootball'),
    ('st-9', 'gran-turismo-7'),
    ('st-9', 'street-fighter-6'),
    ('st-9', 'a-way-out'),
    ('st-9', 'overcooked-2'),
    ('st-9', 'sackboy'),
    ('st-9', 'rocket-league'),
    ('st-9', 'stardew-valley'),
    ('st-9', 'ghost-of-tsushima'),
    ('st-10', 'fc-27'),
    ('st-10', 'efootball'),
    ('st-10', 'mk-11-ultimate'),
    ('st-10', 'tekken-7'),
    ('st-10', 'it-takes-two'),
    ('st-10', 'cuphead'),
    ('st-10', 'gang-beasts'),
    ('st-10', 'crash-team-racing'),
    ('st-10', 'gta-v'),
    ('st-11', 'catan'),
    ('st-11', 'uno'),
    ('st-11', 'monopoly'),
    ('st-11', 'exploding-kittens'),
    ('st-11', 'splendor'),
    ('st-11', 'jenga'),
    ('st-11', 'azul'),
    ('st-12', 'catan'),
    ('st-12', 'uno'),
    ('st-12', 'codenames'),
    ('st-12', 'ultimate-werewolf'),
    ('st-12', 'ticket-to-ride'),
    ('st-12', 'pandemic'),
    ('st-12', 'taboo'),
    ('st-13', 'uno'),
    ('st-13', 'codenames'),
    ('st-13', 'exploding-kittens'),
    ('st-13', 'jenga'),
    ('st-13', 'carcassonne'),
    ('st-13', 'dixit'),
    ('st-13', 'kingdomino'),
    ('st-14', 'catan'),
    ('st-14', 'uno'),
    ('st-14', 'monopoly'),
    ('st-14', 'splendor'),
    ('st-14', 'ticket-to-ride'),
    ('st-14', 'cluedo'),
    ('st-14', 'azul'),
    ('st-19', 'uno'),
    ('st-19', 'codenames'),
    ('st-19', 'jenga'),
    ('st-19', 'ultimate-werewolf'),
    ('st-19', 'dixit'),
    ('st-19', 'taboo'),
    ('st-19', 'kingdomino'),
    ('st-20', 'uno'),
    ('st-20', 'monopoly'),
    ('st-20', 'exploding-kittens'),
    ('st-20', 'splendor'),
    ('st-20', 'carcassonne'),
    ('st-20', 'pandemic'),
    ('st-20', 'cluedo'),
    ('st-15', 'gta-vi'),
    ('st-15', 'marvels-wolverine'),
    ('st-15', 'resident-evil-requiem'),
    ('st-15', 'cod-mw4'),
    ('st-15', 'fc-27'),
    ('st-15', 'nba-2k27'),
    ('st-15', 'f1-25'),
    ('st-15', 'tekken-8'),
    ('st-15', 'split-fiction'),
    ('st-15', 'astro-bot'),
    ('st-15', 'ghost-of-yotei'),
    ('st-15', 'black-myth-wukong'),
    ('st-16', 'gta-vi'),
    ('st-16', '007-first-light'),
    ('st-16', 'saros'),
    ('st-16', 'pragmata'),
    ('st-16', 'hades-ii'),
    ('st-16', 'fc-27'),
    ('st-16', 'wwe-2k26'),
    ('st-16', 'forza-horizon-5'),
    ('st-16', 'mortal-kombat-1'),
    ('st-16', 'spider-man-2'),
    ('st-16', 'monster-hunter-wilds'),
    ('st-16', 'battlefield-6'),
    ('st-17', 'fc-27'),
    ('st-17', 'nba-2k27'),
    ('st-17', 'split-fiction'),
    ('st-17', 'it-takes-two'),
    ('st-17', 'overcooked-2'),
    ('st-17', 'sackboy'),
    ('st-17', 'party-animals'),
    ('st-17', 'lego-star-wars'),
    ('st-17', 'elden-ring-nightreign'),
    ('st-17', 'clair-obscur-expedition-33'),
    ('st-18', 'fc-27'),
    ('st-18', 'nba-2k27'),
    ('st-18', 'wwe-2k26'),
    ('st-18', 'ufc-5'),
    ('st-18', 'f1-25'),
    ('st-18', 'gran-turismo-7'),
    ('st-18', 'forza-horizon-5'),
    ('st-18', 'tekken-8'),
    ('st-18', 'street-fighter-6'),
    ('st-18', 'the-last-of-us-part-i')
)
insert into public.station_games (station_id, game_id)
select s.id, g.id
from desired d
join public.stations s on s.slug = d.station_slug
join public.games g on g.slug = d.game_slug
on conflict do nothing;


-- [7/7] Guest-First Booking (0008_guest_booking.sql)
alter table public.profiles
  add column if not exists phone text;

alter table public.bookings
  add column if not exists customer_name text,
  add column if not exists customer_phone text,
  add column if not exists guest_token text;

alter table public.bookings
  alter column user_id drop not null;

create index if not exists idx_bookings_guest_token
  on public.bookings (guest_token)
  where guest_token is not null;

alter table public.queue_entries
  add column if not exists customer_name text,
  add column if not exists customer_phone text;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_phone text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'nickname'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Pemain Tamu'
  );
  v_phone := nullif(trim(coalesce(new.raw_user_meta_data->>'phone', new.phone, '')), '');

  insert into public.profiles (id, display_name, avatar, role, phone)
  values (new.id, left(v_name, 32), 'kosi-1', 'user', left(v_phone, 24))
  on conflict (id) do update
    set display_name = coalesce(nullif(excluded.display_name, 'Pemain Tamu'), public.profiles.display_name),
        phone = coalesce(excluded.phone, public.profiles.phone);
  return new;
end;
$$;

drop function if exists public.create_booking_v2(uuid, timestamptz, timestamptz, uuid, int, booking_status);

create or replace function public.create_booking_v2(
  p_station_id uuid,
  p_start timestamptz,
  p_end timestamptz,
  p_game_id uuid default null,
  p_party int default 1,
  p_initial_status booking_status default 'pending',
  p_customer_name text default null,
  p_customer_phone text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_station public.stations;
  v_pending_count int := 0;
  v_code text;
  v_order_id text;
  v_minutes numeric;
  v_amount int;
  v_name text;
  v_phone text;
  v_row public.bookings;
begin
  if v_uid is null then
    raise exception 'Sesi pemesan belum aktif. Isi nama & WhatsApp dulu ya.';
  end if;

  if p_end <= p_start then
    raise exception 'Jam selesai harus lebih besar dari jam mulai.';
  end if;

  v_minutes := extract(epoch from (p_end - p_start)) / 60.0;
  if v_minutes < 15 then
    raise exception 'Minimal durasi bermain adalah 15 menit.';
  end if;

  update public.bookings
  set status = 'cancelled',
      payment_status = case when payment_status in ('unpaid','pending') then 'expired' else payment_status end
  where status = 'pending'
    and expires_at is not null
    and expires_at <= now();

  select count(*) into v_pending_count
  from public.bookings
  where user_id = v_uid
    and status = 'pending';

  if v_pending_count >= 2 then
    raise exception 'Kamu masih punya 2 booking yang belum dibayar. Selesaikan atau tunggu 10 menit dulu ya.';
  end if;

  select * into v_station from public.stations where id = p_station_id;
  if not found or v_station.is_active = false then
    raise exception 'Meja sedang dalam perawatan.';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  v_name := left(coalesce(nullif(trim(p_customer_name), ''), v_profile.display_name, 'Pemain Tamu'), 40);
  v_phone := left(nullif(trim(coalesce(p_customer_phone, v_profile.phone, '')), ''), 24);

  if v_profile.id is not null and (p_customer_name is not null or p_customer_phone is not null) then
    update public.profiles
    set display_name = coalesce(nullif(trim(p_customer_name), ''), display_name),
        phone = coalesce(nullif(trim(p_customer_phone), ''), phone)
    where id = v_uid;
  end if;

  loop
    v_code := public.gen_short_code(6);
    exit when not exists (select 1 from public.bookings where code = v_code);
  end loop;

  v_amount := greatest(0, round((v_station.price_per_hour::numeric / 60.0) * v_minutes)::int);
  v_order_id := 'ORD-' || v_code || '-' || to_char(p_start at time zone 'Asia/Jakarta', 'HH24MI');

  insert into public.bookings (
    code,
    station_id,
    user_id,
    game_id,
    during,
    status,
    party_size,
    expires_at,
    amount_idr,
    payment_status,
    order_id,
    customer_name,
    customer_phone
  )
  values (
    v_code,
    p_station_id,
    v_uid,
    p_game_id,
    tstzrange(p_start, p_end, '[)'),
    p_initial_status,
    greatest(1, p_party),
    case when p_initial_status = 'pending' then now() + interval '10 minutes' else null end,
    v_amount,
    case when p_initial_status = 'confirmed' then 'paid' else 'unpaid' end,
    v_order_id,
    v_name,
    v_phone
  )
  returning * into v_row;

  return v_row;
exception
  when exclusion_violation then
    raise exception 'Yah, baru saja diambil orang di jam tersebut.';
end;
$$;

grant execute on function public.create_booking_v2(uuid, timestamptz, timestamptz, uuid, int, booking_status, text, text)
  to authenticated, service_role;


-- [8/8] Session Companion & Tal.Food (0009_innovations.sql)
create table if not exists public.staff_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings on delete cascade,
  station_id uuid not null references public.stations on delete cascade,
  request_type text not null,
  note text,
  status text not null default 'open' check (status in ('open','done')),
  created_at timestamptz not null default now()
);

create index if not exists idx_staff_requests_booking
  on public.staff_requests (booking_id, created_at desc);

alter table public.staff_requests enable row level security;

drop policy if exists "Own or admin read staff_requests" on public.staff_requests;
create policy "Own or admin read staff_requests" on public.staff_requests
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.bookings b
      where b.id = staff_requests.booking_id and b.user_id = auth.uid()
    )
  );

drop policy if exists "Own insert staff_requests" on public.staff_requests;
create policy "Own insert staff_requests" on public.staff_requests
  for insert with check (
    exists (
      select 1 from public.bookings b
      where b.id = staff_requests.booking_id
        and b.user_id = auth.uid()
        and b.status = 'checked_in'
    )
  );

create table if not exists public.match_records (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings on delete cascade,
  game_title text not null,
  player_a text not null,
  score_a int not null default 0,
  player_b text not null,
  score_b int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_match_records_booking
  on public.match_records (booking_id, created_at desc);

alter table public.match_records enable row level security;

drop policy if exists "Own or admin read match_records" on public.match_records;
create policy "Own or admin read match_records" on public.match_records
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.bookings b
      where b.id = match_records.booking_id and b.user_id = auth.uid()
    )
  );

drop policy if exists "Own insert match_records" on public.match_records;
create policy "Own insert match_records" on public.match_records
  for insert with check (
    exists (
      select 1 from public.bookings b
      where b.id = match_records.booking_id
        and b.user_id = auth.uid()
        and b.status = 'checked_in'
    )
  );

create table if not exists public.food_orders (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  booking_id uuid references public.bookings on delete set null,
  station_id uuid references public.stations on delete set null,
  user_id uuid references public.profiles on delete set null,
  guest_token text,
  customer_name text not null,
  customer_phone text,
  items jsonb not null default '[]'::jsonb,
  total_idr int not null default 0,
  note text,
  status text not null default 'pending' check (status in ('pending','preparing','delivered','cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_food_orders_guest
  on public.food_orders (guest_token, created_at desc)
  where guest_token is not null;

create index if not exists idx_food_orders_user
  on public.food_orders (user_id, created_at desc)
  where user_id is not null;

alter table public.food_orders enable row level security;

drop policy if exists "Own or admin read food_orders" on public.food_orders;
create policy "Own or admin read food_orders" on public.food_orders
  for select using (
    public.is_admin()
    or auth.uid() = user_id
  );

drop policy if exists "Own insert food_orders" on public.food_orders;
create policy "Own insert food_orders" on public.food_orders
  for insert with check (auth.uid() = user_id);

grant select, insert, update on public.staff_requests, public.match_records, public.food_orders to authenticated, service_role;

do $$ begin
  alter publication supabase_realtime add table public.staff_requests;
exception when duplicate_object then null; when undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.match_records;
exception when duplicate_object then null; when undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.food_orders;
exception when duplicate_object then null; when undefined_object then null; end $$;
