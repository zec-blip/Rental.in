-- 0014_demo_role.sql: Add read/simulate-only 'demo' role for competition judges.
-- Does NOT modify the primary 'admin' account or weaken 'is_admin()'.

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

-- 3. Add demo role helper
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

-- 4. Allow 'demo' READ-ONLY access to admin_audit_logs (no insert/update/delete)
drop policy if exists "Admin read audit logs" on public.admin_audit_logs;
create policy "Admin or demo read audit logs" on public.admin_audit_logs
  for select using (public.is_admin_or_demo());

-- 5. Keep venue_settings, food_shops, food_items, stations, games strictly admin-only for writes
-- (All existing write policies already check public.is_admin(), so 'demo' is blocked by RLS.)

-- Reload PostgREST schema cache
notify pgrst, 'reload schema';
