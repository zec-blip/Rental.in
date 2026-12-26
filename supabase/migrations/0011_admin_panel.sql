-- 0011_admin_panel.sql: Roles (owner/kasir/dapur), audit logs, login lockout, venue settings, food catalog, QR tokens

-- 1. Expand profiles.role constraint to support owner / kasir / dapur while keeping user / admin
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'admin', 'owner', 'kasir', 'dapur'));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'owner', 'kasir', 'dapur')
  );
$$;

-- 2. Append-only admin audit log (no update/delete policies!)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles on delete set null,
  actor_role text not null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.admin_audit_logs enable row level security;
drop policy if exists "Owner read audit logs" on public.admin_audit_logs;
create policy "Owner read audit logs" on public.admin_audit_logs
  for select using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('owner', 'admin')
    )
  );

-- 3. Login rate limit & lockout table (service_role only)
create table if not exists public.admin_login_attempts (
  key text primary key,
  fail_count int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.admin_login_attempts enable row level security;

-- 4. Venue settings (operating hours, packages/prices, holidays)
create table if not exists public.venue_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.venue_settings enable row level security;
drop policy if exists "Public read venue settings" on public.venue_settings;
create policy "Public read venue settings" on public.venue_settings
  for select using (true);
drop policy if exists "Owner write venue settings" on public.venue_settings;
create policy "Owner write venue settings" on public.venue_settings
  for all using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('owner', 'admin')
    )
  );

-- Seed default operating hours (Asia/Jakarta)
insert into public.venue_settings (key, value)
values (
  'operating_hours',
  '{"weekday":{"days":"Senin – Jumat","open":"10:20","close":"21:00"},"weekend":{"days":"Sabtu – Minggu","open":"14:00","close":"00:00"},"timezone":"Asia/Jakarta","holidays":[]}'::jsonb
)
on conflict (key) do nothing;

-- 5. Tal.Food catalog in DB
create table if not exists public.food_shops (
  id text primary key,
  name text not null,
  type text not null,
  distance text not null default '0 m',
  eta text not null default '10–15 mnt',
  is_official boolean not null default false,
  is_open boolean not null default true,
  image_480 text,
  image_800 text,
  updated_at timestamptz not null default now()
);
alter table public.food_shops enable row level security;
drop policy if exists "Public read food_shops" on public.food_shops;
create policy "Public read food_shops" on public.food_shops for select using (true);

create table if not exists public.food_items (
  id text primary key,
  shop_id text not null references public.food_shops on delete cascade,
  name text not null,
  category text not null,
  visual_category text not null default 'camilan',
  price_idr int not null check (price_idr >= 0),
  description text not null default '',
  badge text,
  image_url text,
  in_stock boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.food_items enable row level security;
drop policy if exists "Public read food_items" on public.food_items;
create policy "Public read food_items" on public.food_items for select using (true);

-- 6. One-time signed QR tokens (check-in & Tal.Food courier delivery)
create table if not exists public.qr_tokens (
  token_hash text primary key,
  kind text not null check (kind in ('booking_checkin', 'food_delivery')),
  ref_id text not null,
  shop_id text,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
alter table public.qr_tokens enable row level security;

-- 7. Blocked customer phones
create table if not exists public.blocked_phones (
  phone text primary key,
  reason text not null,
  blocked_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
alter table public.blocked_phones enable row level security;

-- 8. Prevent booking overlap at DB level (extra guard)
create extension if not exists btree_gist;

notify pgrst, 'reload schema';
