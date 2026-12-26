-- 0015_staff_requests_status.sql
-- Unify staff_requests.status to: 'terkirim', 'diproses', 'selesai'

alter table public.staff_requests
  drop constraint if exists staff_requests_status_check;

-- Normalize legacy values before re-adding constraint
update public.staff_requests
set status = case
  when lower(status) in ('open', 'pending', 'terkirim') then 'terkirim'
  when lower(status) in ('in_progress', 'processing', 'diproses') then 'diproses'
  when lower(status) in ('done', 'completed', 'selesai') then 'selesai'
  else 'terkirim'
end;

alter table public.staff_requests
  alter column status set default 'terkirim';

alter table public.staff_requests
  add constraint staff_requests_status_check
  check (status in ('terkirim', 'diproses', 'selesai'));

notify pgrst, 'reload schema';
