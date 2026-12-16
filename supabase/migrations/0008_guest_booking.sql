-- 0008_guest_booking.sql: Guest-First Booking (Nama + WhatsApp + Anonymous Auth support)

-- 1. Profiles phone column
alter table public.profiles
  add column if not exists phone text;

-- 2. Bookings customer contact & optional guest token for server-side guest checkout
alter table public.bookings
  add column if not exists customer_name text,
  add column if not exists customer_phone text,
  add column if not exists guest_token text;

alter table public.bookings
  alter column user_id drop not null;

create index if not exists idx_bookings_guest_token
  on public.bookings (guest_token)
  where guest_token is not null;

-- 3. Queue entries guest contact
alter table public.queue_entries
  add column if not exists customer_name text,
  add column if not exists customer_phone text;

-- 4. Update user creation trigger to capture phone & nickname (for Anonymous & Email users)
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

-- 5. Replace create_booking_v2 safely (drop previous overload first)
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

  -- Free expired pending checkouts immediately before checking conflicts/limits
  update public.bookings
  set status = 'cancelled',
      payment_status = case when payment_status in ('unpaid','pending') then 'expired' else payment_status end
  where status = 'pending'
    and expires_at is not null
    and expires_at <= now();

  -- Spam guard: limit active unpaid pending bookings per user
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

