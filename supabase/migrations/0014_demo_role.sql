-- 0014_demo_role.sql: Full operational access for judge 'demo' role.
-- Strictly forbids: managing/deleting accounts, changing roles, password/2FA,
-- deleting audit logs, and reading server keys/env.
-- Does NOT modify the primary 'admin' account.

-- 1. Extend profiles.role check to allow 'demo'
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'admin', 'demo'));

-- 2. Keep is_admin() strictly for the real owner ('admin')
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

-- 3. Add demo & operational helpers
create or replace function public.is_demo()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'demo'
  );
$$;

create or replace function public.is_admin_or_demo()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'demo')
  );
$$;

-- 4. Operational tables: allow 'admin' and 'demo' full operational access
drop policy if exists "Admin read audit logs" on public.admin_audit_logs;
drop policy if exists "Admin or demo read audit logs" on public.admin_audit_logs;
create policy "Admin or demo read audit logs" on public.admin_audit_logs
  for select using (public.is_admin_or_demo());
-- Explicitly NO update/delete policies on admin_audit_logs (append-only for everyone!)

drop policy if exists "Admin write venue settings" on public.venue_settings;
create policy "Admin or demo write venue settings" on public.venue_settings
  for all using (public.is_admin_or_demo());

-- 5. Hard guard: prevent ANY non-service-role user (including 'demo') from changing role
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user not in ('postgres', 'service_role') and new.role is distinct from old.role then
    raise exception 'Role cannot be changed by user';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_role on public.profiles;
create trigger trg_protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- Reload PostgREST schema cache
notify pgrst, 'reload schema';
