-- 0010_talfood_v2.sql: Multi-warung Tal.Food orders, booking validation, payment methods & per-warung status tracking

alter table public.food_orders
  add column if not exists order_id text unique,
  add column if not exists booking_code text,
  add column if not exists payment_method text not null default 'qris',
  add column if not exists payment_group text not null default 'QRIS',
  add column if not exists payment_status text not null default 'unpaid',
  add column if not exists shop_orders jsonb not null default '[]'::jsonb;

alter table public.food_orders drop constraint if exists food_orders_status_check;
alter table public.food_orders
  add constraint food_orders_status_check
  check (status in ('pending','preparing','delivered','cancelled','diterima','disiapkan','diantar','sampai'));

alter table public.food_orders drop constraint if exists food_orders_payment_status_check;
alter table public.food_orders
  add constraint food_orders_payment_status_check
  check (payment_status in ('unpaid','awaiting_payment','awaiting_simulation','paid'));

create index if not exists idx_food_orders_booking_code
  on public.food_orders (booking_code)
  where booking_code is not null;

-- Reload PostgREST schema cache so new columns are immediately visible to API routes
notify pgrst, 'reload schema';
