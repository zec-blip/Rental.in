-- 0009_innovations.sql: Session Companion (staff_requests, match_records) & Tal.Food (food_orders)

-- 1. Staff quick requests during checked-in session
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

-- 2. Match score tracker during active session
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

-- 3. Tal.Food orders (linked optionally to booking/station or standalone)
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

-- 4. Grants & Realtime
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

