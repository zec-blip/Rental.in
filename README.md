<p align="center">
  <img src="docs/banner.webp" alt="Rental.in dan Tal.Food" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js" height="22" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19.3-149ECA?style=flat-square&logo=react" height="22" alt="React" />
  <img src="https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=flat-square&logo=supabase" height="22" alt="Supabase" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss" height="22" alt="Tailwind CSS" />
</p>

Rental.in membantu kamu mengecek meja PS dan board game yang kosong lalu mengunci jadwal main langsung dari ponsel. Saat sesi berlangsung, kamu juga bisa memesan camilan lewat Tal.Food dan makanannya diantar ke meja.

<p align="center">
  <a href="#tampilan">Tampilan</a> · <a href="#cara-pakai">Cara pakai</a> · <a href="#instalasi">Instalasi</a> · <a href="#detail-teknis">Teknologi</a> · <a href="CREDITS.md">Kredit</a>
</p>

## Kenapa dibuat

Di rental PS biasa, orang sering sudah berangkat dulu baru sadar semua unit penuh atau game yang dicari tidak terpasang. Catatan jadwal di kertas atau chat juga mudah tabrakan kalau dua pelanggan memesan jam yang sama.

Belum lagi kalau lapar di tengah pertandingan, kamu harus bangun ke kasir dan memutus permainan. Rental.in dan Tal.Food dibuat supaya pengecekan meja, jadwal, check-in, dan pesanan makan berjalan di satu tempat.

## Akses untuk Juri

Gunakan akun admin berikut untuk mencoba seluruh fitur operasional:

- **Web pelanggan:** https://rentalin-chi.vercel.app/
- **Panel admin:** https://rentalin-chi.vercel.app/bf626b0c347aa53a2dbf0566bc27371031c6fb697ad63d03
- **Username / Email:** `caesaral051@gmail.com`
- **Password:** `iniadminrentalin1234ZX`

Langkah singkat untuk mencoba:

1. Buka web pelanggan, pilih meja kosong di denah, lalu buat booking dan lakukan pembayaran simulasi hingga QR check-in muncul.
2. Masuk ke panel admin menggunakan akun di atas untuk melihat booking yang baru masuk di tab **Hari Ini**.
3. Konfirmasi pembayaran (jika metode tunai), lalu scan QR pelanggan lewat tab **Scan** (kamera, upload foto, atau ketik kode manual).
4. Pesan makanan lewat **Tal.Food** dari sisi pelanggan, lalu proses statusnya di tab **Pesanan** admin sampai selesai.

*(Catatan keamanan: jika repositori ini bersifat publik, sebaiknya ganti password atau kirim link panel admin secara terpisah ke panitia setelah penilaian selesai.)*

## Tampilan

### Untuk pelanggan

Sebelum berangkat, cek dulu meja mana yang kosong. Tinggal buka denahnya, pilih lantai dan tanggal, lalu ketuk meja untuk mengunci jam main.

<p align="center">
  <img src="docs/screenshots/denah-pc.webp" width="100%" alt="Denah meja live Rental.in" />
</p>

Bingung mau main apa bersama teman? Cari game PS5, PS4, atau board game lewat katalog lengkap, lalu lihat di meja mana saja game itu tersedia.

<p align="center">
  <img src="docs/screenshots/game-pc.webp" width="100%" alt="Katalog game Rental.in" />
</p>

Setelah memilih meja dan paket durasi, kamu langsung lanjut ke halaman pembayaran online. Pembayaran online saat ini masih simulasi, dan begitu selesai tiket QR check-in langsung muncul untuk ditunjukkan ke staf saat datang.

<p align="center">
  <img src="docs/screenshots/game-hp.webp" width="31%" alt="Katalog game di HP" />
  <img src="docs/screenshots/denah-hp.webp" width="31%" alt="Denah meja di HP" />
  <img src="docs/screenshots/makanan-menu-hp.webp" width="31%" alt="Menu Tal.Food di HP" />
</p>

### Untuk pesan makanan

Lagi asyik main tapi lapar? Kamu tinggal buka Tal.Food dari ponsel, pilih kantin studio atau warung sekitar, lalu masukkan camilan ke keranjang tanpa pindah dari kursi.

<p align="center">
  <img src="docs/screenshots/makanan-warung-pc.webp" width="100%" alt="Daftar warung Tal.Food" />
</p>

Setiap warung punya kategori makanan dan tampilan menu yang mudah dipindai. Kamu bahkan bisa menggabung pesanan dari beberapa warung dalam satu kali kirim, lalu memantau tahapannya sampai tiba di meja.

<p align="center">
  <img src="docs/screenshots/makanan-menu-pc.webp" width="100%" alt="Menu makanan Tal.Food" />
</p>

### Untuk staf (Panel Admin)

Staf tidak perlu lagi menebak jadwal dari buku catatan. Dari panel admin yang tersembunyi, semua booking hari ini, panggilan staf dari meja, dan pesanan makanan masuk dalam satu layar dan terbarui otomatis tanpa memuat ulang halaman.

**Hari Ini**
Ringkasan omzet harian, grafik pendapatan per jam, folder zona (`VIP Room`, `PS4`, `Meja Board`), serta daftar booking yang sedang berjalan dan akan datang. Filter pil (`Status`, `Zona`, `Tanggal`, `Bayar`) membantu menyaring antrean dengan cepat.

<p align="center">
  <img src="docs/screenshots/admin-hari-ini-pc.webp" width="100%" alt="Panel Admin Hari Ini" />
</p>

**Jadwal**
Timeline horizontal dengan baris meja per zona dan kolom jam buka, lengkap dengan garis penunjuk waktu sekarang. Klik balok booking untuk melihat detail, check-in, perpanjang, pindah meja, atau batalkan jadwal.

<p align="center">
  <img src="docs/screenshots/admin-jadwal-pc.webp" width="100%" alt="Panel Admin Jadwal Timeline" />
</p>

**Pesanan Tal.Food**
Papan pesanan dapur dengan tab status (`Baru`, `Disiapkan`, `Diantar`, `Selesai`, `Batal`) beserta jumlahnya. Staf memproses pesanan maju satu tombol berurutan dan perubahan langsung tampil di layar pelanggan.

<p align="center">
  <img src="docs/screenshots/admin-pesanan-pc.webp" width="100%" alt="Panel Admin Pesanan Tal.Food" />
</p>

**Scan QR Check-in**
Mendukung tiga cara validasi lewat server yang sama: kamera langsung dengan deteksi otomatis, upload foto QR, atau input kode booking manual. Hasil verifikasi langsung menampilkan nama, meja, jam, dan status pembayaran.

<p align="center">
  <img src="docs/screenshots/admin-scan-pc.webp" width="100%" alt="Panel Admin Scan QR" />
</p>

**Booking**
Tabel daftar seluruh booking dengan status jadwal dan status pembayaran yang dipisah jelas. Dari sini staf bisa mengonfirmasi pembayaran tunai, melakukan check-in, atau membatalkan booking dengan alasan wajib yang langsung terlihat di struk pelanggan.

<p align="center">
  <img src="docs/screenshots/admin-booking-pc.webp" width="100%" alt="Panel Admin Daftar Booking" />
</p>

**Menu & Katalog Game**
Kelola katalog game PS5, PS4, dan board game lengkap dengan pencarian, filter genre, dan tipe perangkat. Staf bisa menambah, mengubah data, serta memasang atau melepas game dari setiap meja.

<p align="center">
  <img src="docs/screenshots/admin-menu-pc.webp" width="100%" alt="Panel Admin Katalog Game" />
</p>

**Pelanggan**
Riwayat kunjungan, total transaksi, dan pencarian pelanggan berdasarkan nama atau nomor WhatsApp. Memudahkan staf melacak booking aktif dan pelanggan tetap.

<p align="center">
  <img src="docs/screenshots/admin-pelanggan-pc.webp" width="100%" alt="Panel Admin Pelanggan" />
</p>

**Laporan**
Ringkasan pendapatan terpisah antara Rental.in (PS & board game) dan Tal.Food, grafik tren berdasarkan rentang tanggal, peringkat meja serta game terlaris, dan tombol ekspor CSV. Hanya pembayaran berstatus lunas yang dihitung ke omzet.

<p align="center">
  <img src="docs/screenshots/admin-laporan-pc.webp" width="100%" alt="Panel Admin Laporan" />
</p>

**Notifikasi Realtime**
Panel notifikasi yang meluncur dari sidebar untuk memantau booking baru, pesanan makanan masuk, dan panggilan staf dari meja secara langsung. Bisa difilter (`Semua`, `Perlu tindakan`, `Belum dibaca`) dengan suara peringatan yang dapat dimatikan.

<p align="center">
  <img src="docs/screenshots/admin-notifikasi-pc.webp" width="100%" alt="Panel Admin Notifikasi" />
</p>

**Tampilan Admin di HP**
Versi ponsel dirancang khusus dengan tab bar bawah (`Hari Ini`, `Jadwal`, `Scan`, `Pesanan`, `Lainnya`) supaya staf tetap nyaman memproses booking dan check-in sambil berdiri.

<p align="center">
  <img src="docs/screenshots/admin-hari-ini-hp.webp" width="31%" alt="Admin Hari Ini di HP" />
  <img src="docs/screenshots/admin-jadwal-hp.webp" width="31%" alt="Admin Jadwal di HP" />
  <img src="docs/screenshots/admin-pesanan-hp.webp" width="31%" alt="Admin Pesanan di HP" />
</p>

## Cara pakai

```mermaid
flowchart TD
  A["Cek meja kosong<br/>di denah"] --> B["Pilih paket &<br/>kunci jadwal"]
  B --> C["Pembayaran<br/>simulasi"]
  C --> D["Dapat tiket<br/>QR check-in"]
  D --> E["Staf scan QR<br/>di lokasi"]
  E --> F["Pesan makan<br/>di Tal.Food"]
  F --> G["Sesi selesai,<br/>meja kosong"]
```

## Instalasi

Pastikan kamu sudah memasang Node.js 22 LTS, npm, dan memiliki project Supabase.

1. Ambil repositori ke komputermu.

```bash
git clone https://github.com/zec-blip/Rental.in.git
```

2. Masuk ke folder proyek dan pasang paket.

```bash
cd Rental.in && npm install
```

3. Salin file contoh environment lalu isi kredensial Supabase dan kunci acakmu.

```bash
cp .env.example .env.local
```

4. Jalankan semua file SQL di folder `supabase/migrations/` secara berurutan (dari `0001_schema.sql` sampai `0013_food_orders_payment.sql`) di SQL Editor Supabase, lalu ubah `role` satu akun kamu di `public.profiles` menjadi `'admin'`.

5. Nyalakan server lokal.

```bash
npm run dev
```

6. Untuk build produksi, jalankan perintah ini.

```bash
npm run build && npm start
```

## Detail teknis

<details>
<summary>Teknologi yang dipakai</summary>

- Next.js 16.5 (App Router) untuk antarmuka pelanggan, API route server, dan rewrite path admin.
- React 19 dan TypeScript 5 untuk komponen UI dan keamanan tipe data jadwal.
- Tailwind CSS 4 untuk styling responsif gelap.
- Supabase (Postgres, Auth, Realtime) untuk database jadwal, login admin, dan pembaruan otomatis tanpa refresh.
- Motion (`motion/react`) untuk transisi berbasis `transform` dan `opacity`.
- Recharts untuk grafik omzet dan laporan pendapatan.
- `qrcode` dan `jsqr` (ditambah `BarcodeDetector` native) untuk membuat dan membaca QR check-in.

Route utama yang tersedia: `/`, `/denah`, `/game`, `/game/[slug]`, `/booking/[kode]`, `/makanan`, dan `/akun`. Panel admin berjalan di `/panel-internal` yang hanya bisa dibuka lewat rewrite dari `ADMIN_PATH`.

</details>

<details>
<summary>Environment variable</summary>

Nilai asli hanya boleh disimpan di `.env.local` atau dashboard hosting.

| Nama | Wajib | Fungsi |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Anon key untuk client dan Realtime |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya | Service key khusus API route server |
| `ADMIN_PATH` | Ya | Segmen path acak untuk membuka panel admin |
| `QR_SIGNING_SECRET` | Ya | Kunci rahasia HMAC untuk tanda tangan token QR |
| `ADMIN_LOGIN_EMAIL_MAP` | Opsional | Pemetaan username login admin ke email Auth |
| `PAYMENT_PROVIDER` | Opsional | Mode provider pembayaran (`sandbox`) |
| `MIDTRANS_SERVER_KEY` | Opsional | Server key Midtrans jika nanti dihubungkan |
| `MIDTRANS_IS_PRODUCTION` | Opsional | Flag mode produksi Midtrans |
| `XENDIT_SECRET_KEY` | Opsional | Secret key Xendit jika nanti dihubungkan |
| `XENDIT_WEBHOOK_TOKEN` | Opsional | Token verifikasi webhook Xendit |
| `WHATSAPP_VERIFY_API_URL` | Opsional | Endpoint layanan verifikasi WhatsApp |
| `WHATSAPP_VERIFY_TOKEN` | Opsional | Token layanan verifikasi WhatsApp |
| `CRON_SECRET` | Opsional | Rahasia untuk endpoint `/api/cron/expire` |

</details>

<details>
<summary>Struktur database</summary>

```mermaid
erDiagram
  profiles ||--o{ bookings : membuat
  stations ||--o{ bookings : ditempati
  stations ||--o{ station_games : memiliki
  games ||--o{ station_games : dipasang
  games ||--o{ bookings : dimainkan
  bookings ||--o{ sessions : menjalankan
  bookings ||--o{ staff_requests : memanggil
  bookings ||--o{ food_orders : terhubung
  stations ||--o{ food_orders : diantar_ke
  food_shops ||--o{ food_items : menjual
  profiles ||--o{ admin_audit_logs : mencatat

  profiles {
    uuid id PK
    text display_name
    text role
  }
  stations {
    uuid id PK
    text name
    station_type type
    int price_per_hour
  }
  bookings {
    uuid id PK
    text code UK
    uuid station_id FK
    tstzrange during
    booking_status status
    text payment_status
  }
  food_orders {
    uuid id PK
    text code UK
    text booking_code
    text status
    text payment_status
    int total_idr
  }
  qr_tokens {
    text token_hash PK
    text kind
    text ref_id
    timestamptz used_at
  }
```

</details>

<details>
<summary>Keamanan</summary>

- Panel admin disembunyikan lewat rewrite `ADMIN_PATH` di `src/proxy.ts`. Membuka path internal langsung mengembalikan `404`.
- Autentikasi admin memakai Supabase Auth dengan batas percobaan gagal dan masa sesi 8 jam.
- Setiap API admin memvalidasi sesi dan `role = 'admin'` di sisi server. Service key tidak pernah dikirim ke browser.
- Row Level Security (RLS) aktif pada tabel utama dan bentrok jadwal dicegah langsung oleh constraint `EXCLUDE USING gist` pada Postgres.
- QR check-in hanya memuat token acak bertanda tangan HMAC tanpa data pribadi, sekali pakai, dan dicatat di `qr_tokens`.

</details>

## Kredit dan Hak Cipta

Ringkasan aset yang dipakai di repositori ini:

- **Foto zona panel admin** (`public/admin/zones/`): PS5 (Soberian, `CC BY-SA 4.0`), PS4 (Evan-Amos, `Public domain`), dadu board game (Unmismoobjetivo, `CC BY 4.0`) dari Wikimedia Commons.
- **Sampul game** (`public/covers/`): hak cipta penerbit masing-masing (tidak berlisensi bebas), dipakai hanya untuk simulasi lomba.
- **Logo bank, e-wallet, dan QRIS** (`public/logos/payments/`, `public/payments/`): merek dagang pemiliknya, bukan tanda kerja sama resmi.
- **Foto warung dan menu** (`public/food/`): sebagian belum memiliki URL sumber per file; rincian dan status risikonya dicatat jujur di dokumen kredit.
- **Maskot, font, ikon, dan library QR**: `Kosi` dan maskot koki `Tal.Food` karya **Delano Zeco Javier**, font Google (`SIL OFL 1.1`), Hugeicons (`MIT`), `qrcode` (`MIT`, "QR Code" adalah merek dagang terdaftar DENSO WAVE), dan `jsqr` (`Apache-2.0`).

Daftar lengkap per file, URL sumber, lisensi, dan laporan aset berisiko tersedia di [CREDITS.md](CREDITS.md).

Copyright © 2026 Delano Zeco Javier. All rights reserved. Lisensi proprietary tercatat di [LICENSE](LICENSE). Lisensi kode tidak mencakup gambar, logo, sampul game, dan merek dagang milik pihak lain.
