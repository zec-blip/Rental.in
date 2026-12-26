-- 0013_food_orders_payment.sql
-- Tambahkan kolom pembayaran permanen pada food_orders & bersihkan teks sistem dari kolom note

alter table public.food_orders
  add column if not exists booking_code text,
  add column if not exists payment_method text,
  add column if not exists payment_status text not null default 'unpaid',
  add column if not exists paid_at timestamptz,
  add column if not exists paid_by text;

-- Ekstrak booking_code lama dari note bila masih ada teks "Booking: XXX | Bayar: ..."
update public.food_orders
set booking_code = substring(note from 'Booking:\s*([A-Z0-9-]+)')
where booking_code is null and note like 'Booking:%';

-- Hapus teks sistem "Booking: ... | Bayar: ..." dari kolom note agar hanya tersisa catatan pelanggan
update public.food_orders
set note = nullif(
  trim(regexp_replace(note, 'Booking:\s*[^|]+(\|\s*Bayar:\s*[^|]+)?\s*\|?\s*', '', 'i')),
  ''
)
where note ~* '^Booking:';

notify pgrst, 'reload schema';
