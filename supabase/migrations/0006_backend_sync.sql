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

-- 11. Explicit Schema & Table Grants (required for newer Supabase projects with hardened defaults)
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
