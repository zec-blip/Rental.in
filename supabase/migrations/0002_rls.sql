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
create policy "Public read stations" on public.stations for select using (true);
create policy "Admin write stations" on public.stations for all using (public.is_admin());

create policy "Public read games" on public.games for select using (true);
create policy "Admin write games" on public.games for all using (public.is_admin());

create policy "Public read station_games" on public.station_games for select using (true);
create policy "Admin write station_games" on public.station_games for all using (public.is_admin());

create policy "Public read sessions" on public.sessions for select using (true);
create policy "Admin write sessions" on public.sessions for all using (public.is_admin());

create policy "Public read holds" on public.holds for select using (true);
create policy "Admin write holds" on public.holds for all using (public.is_admin());

-- Profiles
create policy "Public read profile display" on public.profiles for select using (true);
create policy "Self update profile" on public.profiles for update using (auth.uid() = id);

-- Bookings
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
create policy "Own or admin read queue" on public.queue_entries for select
  using (auth.uid() = user_id or public.is_admin());
create policy "Own insert queue" on public.queue_entries for insert
  with check (auth.uid() = user_id);

-- Lobbies
create policy "Member or host read lobbies" on public.lobbies for select
  using (
    auth.uid() = host_id
    or public.is_admin()
    or exists (
      select 1 from public.lobby_members lm
      where lm.lobby_id = lobbies.id and lm.user_id = auth.uid()
    )
  );
create policy "Authenticated insert lobbies" on public.lobbies for insert
  with check (auth.uid() = host_id);

-- Lobby members
create policy "Lobby members read" on public.lobby_members for select
  using (
    exists (
      select 1 from public.lobby_members lm
      where lm.lobby_id = lobby_members.lobby_id and lm.user_id = auth.uid()
    )
    or public.is_admin()
  );
create policy "Self update lobby member" on public.lobby_members for update
  using (auth.uid() = user_id);
