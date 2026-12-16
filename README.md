# Rental.in — Pantau Meja PS & Board Game Secara Langsung

Aplikasi web booking dan pemantauan meja rental PlayStation (PS4 Reguler, PS5 VIP Room) serta Board Game secara real-time, dibangun dengan Next.js App Router, Tailwind CSS v4, Motion, dan GSAP.

---

## Status Proyek Saat Ini (Frontend & UI/UX Selesai)

Seluruh tampilan antarmuka, animasi, dan alur pengguna sudah selesai dan berjalan dalam mode state lokal/demo melalui `src/lib/realtime/VenueProvider.tsx`:

- **Beranda (`/`)**
  - Hero interaktif dengan latar `GradientASCII`, animasi teks `FoldText`, `RotatingText`, dan `SplitText`.
  - `HomeSkeleton` tanpa outline dengan kilau diagonal GPU-composited (`transform`) dan fade-out halus saat font serta komponen siap.
  - `GameCarousel` kipas melingkar tak terbatas untuk **66 judul** (50 game PS4/PS5 + 16 Board Game) dengan cover portrait `9:16` (`public/covers/*.avif` & `.webp`).
  - Latar `ShapeWaves`, kartu tarif 3 zona, `FloorMap` interaktif, akordeon FAQ animasi, serta bagian `Lokasi & Jam Buka` (Senin – Jumat, `10.20 – 21.00 WIB`).
- **Denah Live & Modal Booking (`/denah`, `StationSheet.tsx`)**
  - Lantai 1: 10 unit Reguler PS4 + 6 meja Board Game.
  - Lantai 2: 4 ruang privat VIP Room PS5.
  - `StationSheet` ter-portal langsung ke `document.body` agar selalu berada di tengah layar saat di-scroll, lengkap dengan **garis waktu jadwal meja hari ini (`10.20–21.00`)**, tombol slot `Kosong` klik-langsung, input jam manual **24 jam**, dan kalkulasi harga pro-rata per menit.
- **Katalog & Detail Game (`/game`, `/game/[slug]`)**
  - Filter platform dan pencarian game, serta daftar `Meja yang Cocok` yang langsung membuka `StationSheet`.
- **Checkout, Pembayaran & Struk Digital (`/booking/[kode]`)**
  - Countdown batas pembayaran **10 menit** (`10:00`).
  - 9 pilihan metode pembayaran (QRIS, GoPay, DANA, ShopeePay, OVO, BCA, Mandiri, BRI, BNI) menggunakan logo PNG resolusi tinggi (`public/payments/*.png`) tanpa card/outline berat.
  - Konfirmasi geser `SlideCommit`, transisi `FadeContent` (`mist`), dan struk resmi lengkap dengan QR check-in.
- **Lobi Main, Akun & Admin (`/lobi/baru`, `/lobi/[kode]`, `/akun`, `/admin`)**
  - Alur Lobi Main bersama teman, modal login demo (`AuthModal.tsx`: Email & Google), riwayat tiket, serta panel kontrol meja untuk kasir/admin.
- **Fondasi Database Awal**
  - 5 file migrasi SQL sudah tersedia di `supabase/migrations/` (`0001_schema.sql` hingga `0005_game_covers.sql`) beserta browser client helper di `src/lib/supabase/client.ts`.

---

## Aturan Pengembangan Berikutnya

> **Fokus Backend Logic Saja — Jangan Mengubah UI/UX Frontend.**
> Seluruh tata letak, styling, animasi, komponen visual, dan alur halaman sudah final. Tahap berikutnya cukup menghubungkan layer data, autentikasi, RPC, dan webhook di balik `VenueProvider.tsx`, `AuthModal.tsx`, `src/lib/supabase/`, serta API Route Handlers (`src/app/api/**`) tanpa mengubah tampilan komponen.

---

## Langkah Selanjutnya: Implementasi Backend & Supabase

### 1. Setup Project Supabase & Environment Variables
1. Buat project baru di Supabase Dashboard.
2. Buat file `.env.local` di root proyek:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
   ```
3. Pastikan `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di server (`src/app/api/**` atau Server Actions) dan tidak pernah diekspos ke client.

### 2. Jalankan Migrasi Skema SQL & Storage
1. Jalankan seluruh file migrasi di `supabase/migrations/` secara berurutan (`0001_schema.sql` → `0005_game_covers.sql`) melalui Supabase SQL Editor atau Supabase CLI (`supabase db push`).
2. Pastikan ekstensi `btree_gist` (untuk constraint anti-bentrok jadwal booking) dan `pgcrypto` aktif.
3. Buat bucket Storage `covers` (public read) jika ingin menyajikan poster game langsung dari Supabase Storage.

### 3. Aktifkan Supabase Auth (Email & Google OAuth)
1. Di Supabase Dashboard → **Authentication → Providers**:
   - Aktifkan **Email** (konfirmasi email atau magic link/password sesuai kebutuhan).
   - Aktifkan **Google** dengan `Client ID` dan `Client Secret` dari Google Cloud Console, lalu tambahkan Redirect URI:
     `https://<project-ref>.supabase.co/auth/v1/callback`
2. Buat Route Handler `src/app/auth/callback/route.ts` untuk menukar `code` OAuth/Email menjadi cookie sesi via `@supabase/ssr` (`createServerClient`).
3. Tambahkan trigger SQL pada `auth.users` (`after insert`) agar otomatis membuat baris baru di `public.profiles` (`id`, `display_name`, `avatar`, `role`).
4. Hubungkan handler `loginWithEmail`, `loginWithGoogle`, dan `logout` di `src/lib/realtime/VenueProvider.tsx` ke `supabase.auth.signInWithPassword` / `signUp`, `supabase.auth.signInWithOAuth({ provider: "google" })`, dan `supabase.auth.signOut()` tanpa mengubah tampilan `AuthModal.tsx`.

### 4. Hubungkan `VenueProvider.tsx` ke Database & Realtime
1. Saat aplikasi dimuat (`VenueProvider`), ambil data awal `stations`, `games`, `bookings` hari ini, `sessions` aktif, `lobbies`, dan `queue` dari Supabase bila `isSupabaseConfigured()` bernilai `true`.
2. Ganti mutasi lokal pada `VenueProvider.tsx` agar memanggil Supabase RPC / query yang sudah ada di `0003_rpc.sql`:
   - `createBooking` → insert `bookings` dengan status awal `pending` (berlaku 10 menit) dan validasi bentrok jam di level database (`EXCLUDE USING gist`).
   - `joinQueue` → insert antrean ke tabel `queue` dengan estimasi waktu tunggu.
   - `createLobby` & `joinLobby` → kelola data `lobbies` & `lobby_members` secara persisten.
   - Aksi Admin (`/admin`) → check-in, mulai sesi, selesai lebih awal, atau ubah status perawatan lewat RPC khusus `role = 'admin'`.
3. Pasang listener `supabase.channel('venue-live').on('postgres_changes', ...)` agar perubahan status meja, booking baru, dan antrean langsung tersinkronisasi ke seluruh browser secara real-time.

### 5. Integrasi Payment Gateway & Timer 10 Menit Server-Side
1. Tambahkan kolom batas waktu pembayaran (`expires_at timestamptz`) pada tabel `bookings` saat status masih `pending`.
2. Buat API Route `src/app/api/payments/create/route.ts` untuk membuat transaksi ke payment gateway (Midtrans / Xendit / Tripay) sesuai `selectedMethodId` (`qris`, `gopay`, `dana`, `shopeepay`, `ovo`, `bca`, `mandiri`, `bri`, `bni`) dan menyimpan `order_id` serta `payment_method` ke database.
3. Buat Webhook Route `src/app/api/payments/webhook/route.ts` untuk memverifikasi signature dari payment gateway, lalu mengubah status booking dari `pending` → `confirmed` dan mencatat `paid_at`.
4. Tambahkan cron/scheduled job (Supabase `pg_cron` atau Edge Function) setiap 1 menit untuk membatalkan otomatis (`cancelled` / `expired`) booking `pending` yang melewati `expires_at` (10 menit), sehingga slot meja kembali `Kosong` secara real-time.

### 6. Proteksi Sesi & Otorisasi Admin
1. Tambahkan `src/middleware.ts` menggunakan `@supabase/ssr` untuk menyegarkan cookie sesi pada setiap request.
2. Pastikan seluruh policy RLS (`0002_rls.sql`) sudah aktif:
   - User hanya dapat membaca/membuat booking miliknya sendiri dan melihat slot terisi secara publik tanpa membocorkan data pribadi user lain.
   - Hanya user dengan `profiles.role = 'admin'` yang diizinkan melakukan check-in, menutup sesi, atau mengubah status meja di `/admin`.

---

## Menjalankan Proyek Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` di browser. Untuk verifikasi lint dan production build:

```bash
npm run lint
npm run build
```
