-- 0012_food_orders_diantar.sql
-- 1. Tambahkan status 'diantar' tersendiri di food_orders (serta tetap kompatibel dengan data lama)
alter table public.food_orders drop constraint if exists food_orders_status_check;
alter table public.food_orders
  add constraint food_orders_status_check
  check (status in ('pending', 'preparing', 'diantar', 'delivered', 'cancelled'));

-- 2. Simpan token QR yang sama per booking di tabel qr_tokens agar tidak berubah sampai dipakai / batal
alter table public.qr_tokens
  add column if not exists token text;

create index if not exists idx_qr_tokens_ref_kind
  on public.qr_tokens (kind, ref_id)
  where used_at is null;

notify pgrst, 'reload schema';
