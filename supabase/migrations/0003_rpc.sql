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
