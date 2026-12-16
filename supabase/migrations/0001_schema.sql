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

-- Public safe view for floor map availability
create or replace view public.station_busy with (security_invoker = false) as
  select station_id, during from public.bookings where status in ('confirmed','checked_in');
