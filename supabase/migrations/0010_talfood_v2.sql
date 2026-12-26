-- 0010_talfood_v2.sql: Multi-warung Tal.Food orders, booking validation, payment groups & per-warung status tracking

alter table public.food_orders
  add column if not exists order_id text unique,
  add column if not exists booking_code text,
  add column if not exists payment_method text not null default 'gabung_ps',
  add column if not exists payment_group text not null default 'Kasir',
  add column if not exists payment_status text not null default 'unpaid',
  add column if not exists shop_orders jsonb not null default '[]'::jsonb;

-- Update status check constraint to support Indonesian per-warung statuses while keeping legacy values
alter table public.food_orders drop constraint if exists food_orders_status_check;
alter table public.food_orders
  add constraint food_orders_status_check
  check (status in ('pending','preparing','delivered','cancelled','diterima','disiapkan','diantar','sampai'));

alter table public.food_orders drop constraint if exists food_orders_payment_status_check;
alter table public.food_orders
  add constraint food_orders_payment_status_check
  check (payment_status in ('unpaid','awaiting_simulation','paid'));

create index if not exists idx_food_orders_booking_code
  on public.food_orders (booking_code)
  where booking_code is not null;
