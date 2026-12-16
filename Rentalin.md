# PRD Meja Kosong

**Rental PS & Board Game dengan Denah Live, Antrean Real-time, dan Lobi Main** Versi 1.0 · Disusun 15 Desember 2026 · Target kumpul: 31 Desember 2026 · Hari Expo: 7 Januari 2027 Stack: Next.js (App Router, TypeScript), Tailwind CSS v4, Supabase (Postgres, Auth, Realtime, Storage)

---

## 1. Ringkasan Produk

**Meja Kosong** adalah landing page sekaligus web app mini untuk sebuah rental PlayStation dan board game di area kampus/kos. Masalah utamanya nyata: mahasiswa datang jauh-jauh lalu ternyata penuh, atau janjian mabar tapi tidak ada yang tahu siapa yang jadi datang. Solusinya adalah **denah ruangan 2D ala memilih kursi bioskop**, di mana setiap TV/meja punya status live (kosong, sedang main, tinggal 10 menit, dipesan), ditambah **Lobi Main**: link ajakan yang membuat teman muncul real-time sampai kuorum terpenuhi.

Produk ini bukan katalog. Fitur intinya adalah **Denah Meja Live + Antrean Main + Lobi Main**, bisa dicoba juri di HP dalam kurang dari 30 detik.

### 1.1 Nama dan Identitas

**Nama terpilih:** ** Rental.in**

**Maskot: Kosi**, makhluk bulat gemuk berbentuk bantal duduk dengan dua mata kecil dan kabel stik PS sebagai ekor. Ekspresinya berubah sesuai status ruangan (mengantuk saat sepi, melonjak saat penuh, bengong saat loading). Kosi dibuat sebagai SVG sederhana sehingga ringan dan bisa dianimasikan.

### 1.2 Tujuan

1. Memenangkan penilaian juri Informatics Expo UII lewat fitur inti yang unik, interaktif, dan bisa dicoba langsung.
2. Menunjukkan UMKM nyata yang memecahkan masalah nyata (ketersediaan dan koordinasi mabar).
3. Membangun web yang ringan (LCP di bawah 2,0 detik di 4G, JS awal di bawah 150 KB gzip) tapi tetap kaya animasi halus.
4. Selesai dan stabil sebelum 31 Desember 2026, demo siap 7 Januari 2027.

### 1.3 Non-Goals (sengaja tidak dikerjakan)

- Pembayaran online sungguhan (diganti kode booking dan bayar di tempat; ada mock QRIS untuk demo).
- Aplikasi native.
- Kalkulator harga atau estimasi biaya sebagai fitur unggulan (harga hanya ditampilkan sebagai info).
- Sistem chat penuh (Lobi hanya punya reaksi cepat dan status siap).

---

## 2. Persona dan Skenario

**Raka (20, mahasiswa, gamer).** Mau main FC 26 bareng 3 teman jam 8 malam. Ingin tahu meja mana kosong dan mengajak teman tanpa spam grup WhatsApp.

**Tiara (19, mahasiswi, suka board game).** Mencari tempat main Catan untuk 4 orang, ingin melihat game yang tersedia beserta jumlah pemain dan durasinya.

**Pak Dimas (pemilik rental, 34).** Perlu memantau meja, mengubah status cepat dari HP, mengelola katalog game, dan melihat statistik jam ramai.

**Juri Expo.** Punya waktu 2 sampai 3 menit di booth. Harus paham dalam 5 detik, bisa mencoba sendiri di HP, dan melihat sinkronisasi real-time antar dua HP.

---

## 3. Konsep Desain: "Warung Arcade Imut"

Nuansa: poster arcade tahun 90-an yang dicetak di kertas krem, dipadu stiker-stiker lucu. Cute tapi tegas, bukan pastel generik. Setiap elemen terasa seperti stiker yang ditempel di meja kayu.

### 3.1 Prinsip Anti-AI-Slop

- Tanpa gradien ungu-biru neon, tanpa glassmorphism berlebihan, tanpa kartu melayang dengan blur dan glow.
- Tanpa font pasaran (Inter, Roboto, Poppins, Space Grotesk).
- Bayangan keras tanpa blur (offset solid), border tebal 2,5 px berwarna tinta.
- Sudut membulat besar tapi tidak seragam: kartu berputar miring 0,5 sampai 1,5 derajat seperti stiker yang ditempel tangan.
- Ikon digambar sendiri (SVG tebal dengan ujung bulat), bukan paket ikon generik.
- Copywriting santai bahasa gaul kampus, tanpa kalimat korporat.

### 3.2 Palet Warna (token Tailwind)

| Token | Hex | Pemakaian |
| --- | --- | --- |
| `paper` | #FFF4DC | Latar utama (kertas krem) |
| `ink` | #1D1A2F | Teks, border, bayangan keras |
| `tomat` | #FF5A3C | CTA utama, status "tinggal 10 menit" |
| `kuning` | #FFC93C | Aksen, harga, highlight |
| `tosca` | #19B5A5 | Status "kosong" |
| `permen` | #FF8FB8 | Aksen lucu, VIP, maskot |
| `biru-tinta` | #3B4BDB | Link, fokus, board game |
| `abu-hangus` | #B9B2A3 | Status "sedang main" / nonaktif |

Mode gelap opsional ("Mode Malam"): latar #14112A, kertas jadi #241F45, border tetap terang agar karakter stiker bertahan. Dibuat lewat CSS variable, bukan menggandakan class.

### 3.3 Tipografi

- **Judul: Bagel Fat One** (tebal, bulat, menggemaskan). Dipakai hanya untuk heading besar.
- **Isi: Instrument Sans** (bersih, tidak pasaran, nyaman dibaca di HP).
- **Angka, harga, timer, kode: DM Mono** supaya timer tidak "bergoyang" (tabular).
- Semua dimuat lewat `next/font/google` dengan `display: swap`, subset latin, dan hanya bobot yang dipakai (maks 4 file font).

### 3.4 Layout Tidak Biasa

- **Hero asimetris:** judul raksasa miring di kiri yang "ditumpuk" stiker (Kosi, tiket, stik PS), mini-denah hidup di kanan yang sudah berdenyut dengan data asli sehingga tamu langsung melihat fitur utama tanpa scroll.
- **Navigasi bawah ala dock HP** (Denah, Game, Lobi, Akun), bukan hamburger menu. Di desktop berubah menjadi rel vertikal di sisi kiri.
- **Section bergaya tumpukan kertas:** tepi atas bergerigi (CSS mask), tiap section sedikit menimpa section sebelumnya.
- **Denah ruangan sebagai tokoh utama:** menempati hampir seluruh layar di halaman `/denah`, dengan panel detail naik dari bawah (bottom sheet) di HP.
- **Marquee jadwal ramai** (tulisan berjalan: "Kamis malam FC 26 penuh · Minggu sore Catan") sebagai pemisah section.

### 3.5 Referensi yang Dipakai

- **Kartu bertingkat melengkung** (referensi Nintendo Switch dan FaceCards): dipakai untuk carousel game. Kartu tengah membesar, kartu samping miring, tiap kartu berwarna sesuai genre.
- **Denah kursi bioskop** (referensi IMAGIX): grid blok kecil dengan layar di atas, kursi terpilih menyala. Di sini "kursi" adalah TV/meja, "layar" diganti pintu masuk dan kasir.
- **Ikon aplikasi berbentuk maskot** (referensi kumpulan ikon kucing dan kelinci): gaya bentuk sederhana, mata besar, siluet kuat. Menjadi bahasa visual Kosi dan avatar pemain di lobi.
- **Dashboard toko game gelap** (referensi G Play): hanya diambil pola daftar "teman online" untuk panel anggota lobi. Warna dan atmosfernya sengaja tidak ditiru agar identitas tetap sendiri.

---

## 4. Arsitektur Informasi dan Rute

| Rute | Isi | Render |
| --- | --- | --- |
| `/` | Landing: hero, mini-denah live, cara kerja, carousel game, harga, FAQ | Statis + ISR 60 detik, mini-denah client |
| `/denah` | Denah penuh, filter tipe, pilih meja, booking | Client + Realtime |
| `/game` | Katalog game PS dan board game | ISR + tag cache |
| `/game/[slug]` | Detail game, gambar, pemain, durasi, konsol/meja yang cocok | ISR |
| `/lobi/baru` | Buat lobi | Client |
| `/lobi/[kode]` | Ruang lobi real-time | Client + Realtime |
| `/booking/[kode]` | Tiket digital + QR | Server |
| `/masuk` | Login/daftar | Server action |
| `/akun` | Profil, riwayat, lobi saya | Server |
| `/admin` | Dashboard pemilik (role admin) | Server + Realtime |
| `/admin/game`, `/admin/meja` | Kelola katalog dan denah | Server |

---

## 5. Fitur Inti: Denah Live, Antrean, dan Lobi Main

### 5.1 Denah Meja Live

Denah 2D berupa SVG tunggal berisi "stasiun" (station). Ada 3 tipe:

1. **Reguler** (PS4/PS5 + TV 43"): contoh Rp8.000 per jam.
2. **VIP** (PS5 + TV 55" + sofa + AC kamar tertutup): contoh Rp18.000 per jam.
3. **Meja Board Game** (meja 4 sampai 6 kursi, rak game): contoh Rp5.000 per orang per 2 jam, atau Rp15.000 per meja per jam.

*(Harga di atas contoh data seed; pemilik mengubahnya lewat admin.)*

**Status tampilan** (dihitung di klien dari data, bukan disimpan):

| Status | Warna | Aturan |
| --- | --- | --- |
| Kosong | tosca | Tidak ada sesi aktif atau hold aktif sekarang |
| Dipegang | kuning | Ada `hold` belum kedaluwarsa (5 menit) |
| Sedang main | abu-hangus | Sesi berjalan, sisa lebih dari 10 menit |
| Tinggal 10 menit | tomat berkedip lembut | Sisa 10 menit atau kurang |
| Dipesan nanti | biru-tinta bergaris | Ada booking dalam slot waktu yang dipilih |
| Perawatan | abu dengan silang | `is_active = false` |

**Interaksi:**

- Ketuk stasiun, bottom sheet naik: nama (misal "PS5 Kosi-3"), tipe, harga per jam, foto, daftar game terpasang (gambar kecil), sisa waktu, dan tombol "Pesan" atau "Masuk antrean".
- Pilih tanggal dan jam di bar atas denah. Denah langsung menampilkan ketersediaan di slot itu (query `tstzrange`).
- Filter game: pilih "FC 26" lalu denah menyorot hanya stasiun yang punya game itu, sisanya memudar (opacity 0,25).
- Ketuk lama atau tombol "Bandingkan" untuk membandingkan 2 stasiun (opsional, prioritas rendah).

### 5.2 Pencocokan Game ke Stasiun

Pengunjung memilih game, sistem merekomendasikan stasiun:

1. Ambil `station_games` untuk game itu.
2. Saring stasiun yang sesuai jumlah pemain (`players_min`/`players_max` game vs `capacity` stasiun).
3. Urutkan: kosong sekarang lebih dulu, lalu yang selesai paling cepat, lalu harga termurah.
4. Tampilkan 3 teratas sebagai kartu "Cocok buat kalian" dengan estimasi waktu tunggu ("kosong dalam 14 menit").

### 5.3 Antrean Main

Jika semua stasiun yang cocok terisi, pengunjung bisa **masuk antrean** untuk game/tipe tertentu.

- Antrean per tipe stasiun dan game, urutan berdasarkan `created_at`.
- Saat sesi berakhir (admin menekan Selesai atau waktu habis), trigger Postgres mengambil antrean teratas yang cocok dan membuat **hold 5 menit** atas stasiun itu, lalu mengirim notifikasi real-time "Mejamu kosong! Tahan 5:00".
- Hold tidak diklaim dalam 5 menit: dilewati, antrean berikutnya dipanggil.
- Posisi antrean ditampilkan live ("Kamu urutan 2, kira-kira 18 menit").

### 5.4 Lobi Main

Pengunjung membuat lobi: pilih game, jam, jumlah pemain minimal (kuorum). Sistem membuat kode 6 karakter (tanpa huruf mirip seperti O/0/I/1) dan link `/lobi/[kode]` plus QR.

- Teman membuka link, masuk sebagai akun atau tamu (anonymous auth), memilih nama panggilan dan avatar Kosi.
- Anggota muncul real-time sebagai deretan avatar yang "melompat masuk" dengan animasi spring.
- Setiap anggota punya tombol **"Siap"**; progres kuorum berupa bar ("3 dari 4 siap").
- Saat kuorum terpenuhi, host mendapat tombol **"Kunci Meja"** yang menjalankan RPC booking atomik untuk stasiun terbaik, dan seluruh anggota langsung diarahkan ke tiket kelompok.
- Lobi kedaluwarsa otomatis 2 jam setelah dibuat bila tidak terkunci.
- Presence (siapa yang sedang online di halaman lobi) lewat Realtime Presence, tidak ditulis ke database.
- Reaksi cepat (emoji stiker) lewat Realtime Broadcast, tidak ditulis ke database.

---

## 6. Requirement Fungsional

### 6.1 Autentikasi

- Supabase Auth: **magic link email**, **Google OAuth**, dan **masuk sebagai tamu** (anonymous sign-in) supaya juri bisa mencoba tanpa mengisi apa pun.
- Tamu bisa "naik kelas" ke akun penuh (`linkIdentity`) tanpa kehilangan lobi dan booking.
- Profil dibuat otomatis lewat trigger `on auth.users insert`.
- Peran: `user`, `admin`. Disimpan di `profiles.role`, **bukan** di metadata yang bisa diubah klien. Dicek di RLS dan middleware.
- Sesi di cookie lewat `@supabase/ssr`; middleware menyegarkan token.

### 6.2 Booking

- Durasi pilihan: 1, 2, 3 jam atau "paket malam".
- Booking membuat `bookings` dengan `during tstzrange`. Exclusion constraint mencegah dua booking aktif tumpang tindih di stasiun yang sama, sehingga bentrok ditolak oleh database, bukan oleh aplikasi.
- Kode booking 6 karakter, tiket digital dengan QR untuk di-scan admin.
- Pembatalan oleh pengguna maksimal 30 menit sebelum mulai; pembatalan memicu promosi antrean.

### 6.3 Katalog Game

- Data game: judul, platform (PS4/PS5/Board), genre, pemain min/maks, durasi, usia, cover, galeri 3 gambar, deskripsi pendek, tag (co-op, versus, party).
- Filter cepat: platform, jumlah pemain, genre. Pencarian judul dengan debounce 200 ms (client filter pada data statis yang sudah di-cache, tanpa hit database).
- Kartu game pada carousel: tiga kartu terlihat, kartu tengah membesar.

### 6.4 Admin (Pemilik)

- Kontrol cepat tiap stasiun dari HP: **Mulai sesi**, **Tambah waktu 30 menit**, **Selesai**, **Perawatan**.
- Scan/ketik kode booking untuk check-in.
- CRUD game dan penempatan game ke stasiun.
- Editor denah sederhana: seret stasiun di grid 24x16 (posisi disimpan sebagai integer grid).
- Statistik ringkas: okupansi per jam (7 hari), game terpopuler, jumlah lobi terkunci.

### 6.5 Konten Landing

Hero, mini-denah hidup, "Cara kerja" 3 langkah (Intip meja, Ajak teman, Kunci), carousel game, kartu harga tiga tipe, jam buka dan lokasi, FAQ, footer dengan kredit "Dibuat untuk Informatics Expo UII".

---

## 7. Skema Database Supabase

```sql
create extension if not exists btree_gist;

create type station_type as enum ('reguler','vip','board');
create type booking_status as enum ('pending','confirmed','checked_in','done','cancelled','no_show');
create type lobby_status as enum ('open','locked','expired','cancelled');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default 'Pemain Baru',
  avatar text not null default 'kosi-1',
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create table stations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type station_type not null,
  console text,                       -- 'PS5','PS4', null untuk board
  capacity int not null default 4,
  price_per_hour int not null,
  grid_x int not null, grid_y int not null,
  grid_w int not null default 2, grid_h int not null default 2,
  photo_url text,
  is_active boolean not null default true
);

create table games (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  platform text not null check (platform in ('PS4','PS5','BOARD')),
  genre text[] not null default '{}',
  players_min int not null default 1,
  players_max int not null default 4,
  duration_min int,
  age_rating text,
  cover_url text not null,
  gallery text[] not null default '{}',
  blurb text,
  accent text not null default '#FF5A3C'
);

create table station_games (
  station_id uuid references stations on delete cascade,
  game_id uuid references games on delete cascade,
  primary key (station_id, game_id)
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  station_id uuid not null references stations,
  user_id uuid not null references profiles,
  lobby_id uuid,
  game_id uuid references games,
  during tstzrange not null,
  status booking_status not null default 'confirmed',
  party_size int not null default 1,
  created_at timestamptz not null default now(),
  constraint no_overlap exclude using gist
    (station_id with =, during with &&)
    where (status in ('confirmed','checked_in'))
);
create index on bookings using gist (station_id, during);

create table sessions (          -- sesi bermain yang sedang berjalan
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references stations,
  booking_id uuid references bookings,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  closed_at timestamptz
);
create unique index one_open_session on sessions (station_id) where closed_at is null;

create table holds (             -- penahanan 5 menit dari antrean
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references stations,
  user_id uuid not null references profiles,
  expires_at timestamptz not null,
  claimed boolean not null default false
);

create table queue_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles,
  station_type station_type,
  game_id uuid references games,
  party_size int not null default 1,
  status text not null default 'waiting' check (status in ('waiting','called','claimed','skipped','left')),
  created_at timestamptz not null default now()
);
create index on queue_entries (status, created_at);

create table lobbies (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  host_id uuid not null references profiles,
  game_id uuid references games,
  wanted_start timestamptz not null,
  duration_h int not null default 2,
  quorum int not null default 2 check (quorum between 2 and 8),
  status lobby_status not null default 'open',
  booking_id uuid references bookings,
  expires_at timestamptz not null default now() + interval '2 hours',
  created_at timestamptz not null default now()
);

create table lobby_members (
  lobby_id uuid references lobbies on delete cascade,
  user_id uuid references profiles on delete cascade,
  nickname text not null,
  avatar text not null default 'kosi-1',
  is_ready boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (lobby_id, user_id)
);
```

### 7.1 Row Level Security

RLS **wajib aktif** pada semua tabel.

- `stations`, `games`, `station_games`: SELECT untuk semua (anon), tulis hanya admin.
- `sessions`: SELECT untuk semua (diperlukan denah publik; kolom tidak memuat data pribadi). Tulis lewat RPC admin.
- `bookings`: SELECT hanya pemilik, anggota lobi terkait, dan admin. Denah publik **tidak** membaca tabel ini langsung, melainkan view `station_busy` (hanya `station_id` dan `during`, tanpa identitas).
- `lobbies`: SELECT jika punya kode (lewat RPC `get_lobby(code)`) atau anggota; INSERT oleh pengguna terautentikasi (termasuk tamu).
- `lobby_members`: SELECT oleh sesama anggota; UPDATE hanya baris sendiri (`is_ready`, `nickname`).
- `profiles`: SELECT nama dan avatar untuk semua, UPDATE hanya baris sendiri dan **tanpa** hak mengubah `role` (dijaga oleh trigger atau kolom terpisah).
- Fungsi pembantu `is_admin()` bertipe `security definer`, stabil, memeriksa `profiles.role`.

```sql
create view station_busy with (security_invoker = false) as
  select station_id, during from bookings where status in ('confirmed','checked_in');
```

### 7.2 RPC (Fungsi Postgres) Utama

Semua operasi yang butuh konsistensi dijalankan di database, bukan di klien.

- `create_booking(station_id, start, hours, game_id, party)`: validasi stasiun aktif, buat `tstzrange`, insert. Bila bentrok, exclusion constraint melempar error `23P01` yang diterjemahkan menjadi "Yah, baru saja diambil orang".
- `create_lobby(game_id, wanted_start, duration_h, quorum, nickname)`: buat kode unik (loop dengan retry), tambahkan host sebagai anggota.
- `join_lobby(code, nickname, avatar)`: validasi lobi `open`, belum kedaluwarsa, belum penuh (maks 8), insert anggota idempotent (`on conflict do update`).
- `set_ready(lobby_id, ready)`.
- `lock_lobby(lobby_id)`: hanya host; hitung anggota siap >= kuorum; cari stasiun terbaik yang kosong pada slot dan cocok kapasitasnya (`for update skip locked`); buat booking; ubah status lobi ke `locked`; semuanya satu transaksi.
- `start_session(station_id, minutes)`, `extend_session(station_id, minutes)`, `close_session(station_id)`: admin only. `close_session` memanggil `promote_queue(station_id)`.
- `promote_queue(station_id)`: ambil entri antrean `waiting` teratas yang cocok (`for update skip locked`), buat `holds` 5 menit, ubah status ke `called`.
- `claim_hold(hold_id)`: ubah hold menjadi booking mulai sekarang.
- `expire_stuff()`: dijalankan **pg\_cron** tiap menit; menandai hold kedaluwarsa, memanggil antrean berikutnya, menandai lobi kedaluwarsa, menutup sesi yang melewati `ends_at` dengan toleransi 2 menit.

---

## 8. Logika Real-time

### 8.1 Satu Channel, Bukan Banyak

Untuk hemat koneksi dan RAM, klien membuka **maksimal 2 channel** sekaligus:

1. `venue:main`: Postgres Changes pada `sessions`, `holds`, dan `stations` (jumlahnya kecil, di bawah 20 baris). Dipakai oleh `/`, `/denah`, `/admin`.
2. `lobby:{kode}`: hanya aktif di halaman lobi. Berisi Postgres Changes `lobby_members` dan `lobbies` (filter `lobby_id=eq.xxx`), Presence, dan Broadcast untuk reaksi.

Channel ditutup saat komponen unmount dan saat tab disembunyikan lebih dari 60 detik (`visibilitychange`), lalu dibuka lagi dengan satu fetch penyegar saat tab kembali.

### 8.2 Store Ringan

Tanpa library state berat. Satu store kecil memakai `useSyncExternalStore`: `Map<stationId, StationState>`. Event real-time hanya mengganti satu entri, dan setiap komponen stasiun berlangganan **entrinya sendiri** lewat selector, sehingga mengubah satu meja tidak me-render ulang 20 meja lain.

### 8.3 Timer Tanpa Beban

- Server tidak pernah menyiarkan detik. Server hanya menyimpan `ends_at`.
- Klien menyinkronkan jam sekali saat load (`offset = serverNow - clientNow` dari header `Date` respons RPC `server_time()`), lalu menghitung sisa waktu secara lokal.
- **Satu** `requestAnimationFrame`/`setInterval(1000)` global yang memperbarui teks timer lewat subscriber, bukan satu interval per meja. Timer tidak berjalan bila tab tersembunyi.
- Status "tinggal 10 menit" dihitung dari `ends_at - now`; transisi warna ditangani CSS, bukan JS.

### 8.4 Penanganan Koneksi Putus

Indikator kecil "Live" (titik tosca) berubah menjadi "Menyambung ulang" (kuning) bila channel terputus. Saat tersambung kembali, klien melakukan satu fetch penuh untuk rekonsiliasi supaya tidak ada status basi. Aksi menulis memakai optimistic UI dengan rollback bila RPC gagal.

---

## 9. Performa, Cache, dan Ringan di RAM

### 9.1 Target

| Metrik | Target |
| --- | --- |
| LCP (4G, Moto G Power) | di bawah 2,0 s |
| INP | di bawah 150 ms |
| CLS | di bawah 0,05 |
| JS awal rute `/` | di bawah 150 KB gzip |
| JS rute `/denah` | di bawah 220 KB gzip |
| Memori tab setelah 10 menit di denah | di bawah 120 MB |
| Frame rate animasi | 60 fps stabil di HP kelas menengah |

### 9.2 Strategi Cache

- **Data statis** (game, stasiun, harga): Server Component dengan `unstable_cache` dan tag (`games`, `stations`), revalidate 3600 detik. Admin yang mengubah data memanggil `revalidateTag` lewat Server Action sehingga perubahan muncul tanpa deploy.
- **Halaman `/` dan `/game/*`**: ISR (`revalidate = 60`).
- **Data live** (sesi, hold): **tidak** di-cache server; diambil sekali saat load dan selanjutnya dari Realtime.
- **Gambar**: `next/image` dengan format AVIF/WebP, `sizes` yang tepat, `priority` hanya untuk hero, `placeholder="blur"` memakai blurDataURL kecil (maks 32 piksel) yang dibuat saat upload. Cover game dikompres ke lebar maksimum 480 px, galeri 960 px.
- **Service Worker ringan** (Serwist) untuk precache aset statis dan cache-first untuk gambar game; data live selalu network-only.
- **Pencarian dan filter game** dilakukan di klien dari satu payload JSON kecil (kurang dari 30 KB), tanpa permintaan ke database.

### 9.3 Rendering Denah Hemat

- Denah satu elemen `<svg>` dengan `<g>` per stasiun yang dibungkus `React.memo`. Tidak ada library chart atau canvas berat.
- Animasi status memakai CSS (`opacity`, `transform`) dan atribut SVG sederhana, bukan JS per frame.
- Bayangan keras memakai `box-shadow` solid atau `<use>` offset, **bukan** `filter: drop-shadow` atau blur SVG (mahal di GPU HP).
- Komponen berat (bottom sheet detail, carousel, editor admin) dimuat dengan `next/dynamic`.
- Tidak ada library animasi besar: gunakan `motion` (paket kecil) dengan `LazyMotion` + `domAnimation` (sekitar 5 KB awal) hanya untuk spring dan layout; sisanya CSS murni dan View Transitions API.

### 9.4 Server dan Database

- Indeks pada semua kolom filter (lihat skema), indeks GiST pada `during`.
- Realtime hanya mengaktifkan publikasi untuk tabel yang perlu (`sessions`, `holds`, `stations`, `lobbies`, `lobby_members`).
- Payload Realtime kecil: kolom dijaga ramping, tidak menaruh teks panjang di tabel yang dipantau.
- Rate limit pada RPC pembuat lobi dan booking: maksimal 10 permintaan per menit per pengguna (dicek di dalam fungsi lewat tabel hitung ringan atau pg\_net/Edge middleware).

---

## 10. Sistem Animasi: Halus, Ala iOS

Prinsip: **semua gerak punya fisika dan alasan**. Tidak ada elemen yang muncul tiba-tiba.

- **Kurva dan spring:** transisi umum `cubic-bezier(0.22, 1, 0.36, 1)` (easeOutExpo lembut) 450 ms. Interaksi sentuh memakai spring (`stiffness 260, damping 26`) agar terasa seperti iOS.
- **Fade + blur masuk:** elemen section masuk dari `opacity 0, translateY 16px, blur(8px)` ke jelas dalam 600 ms. Blur dipakai hemat dan hanya pada elemen kecil/teks saat masuk (bukan permukaan luas), lalu dilepas (`will-change` dihapus setelah selesai).
- **Stagger:** anak-anak list masuk berurutan dengan jeda 40 ms, maksimal 8 item, sisanya langsung.
- **Bottom sheet:** ditarik dengan gestur (drag) dengan rubber-band di ujung, snap ke 3 titik (tertutup, setengah, penuh), kecepatan gestur memengaruhi snap.
- **Stasiun di denah:** ketuk membuat stasiun "menekan" (scale 0,96) lalu memantul (scale 1,03) lalu stabil. Status berubah dengan crossfade warna 300 ms.
- **Avatar lobi:** melompat masuk dengan spring dan sedikit rotasi acak, keluar dengan fade-scale.
- **Transisi antar halaman:** View Transitions API; kartu game membesar menjadi halaman detail (shared element). Fallback: fade halus.
- **Kosi:** mengedip tiap 4 sampai 7 detik (interval acak), mengikuti kursor/sentuhan dengan mata (CSS variable dari satu `pointermove` yang di-throttle).
- **Scroll:** bukan scroll-jacking. Hanya parallax kecil pada stiker hero (transform saja) dan marquee bergerak lambat. Dimatikan penuh pada `prefers-reduced-motion`.
- **Aturan performa animasi:** hanya `transform`, `opacity`, dan sesekali `filter: blur` pada elemen kecil. Dilarang menganimasikan `width`, `height`, `top`, `left`, atau `box-shadow` secara kontinu.
- **Loading:** skeleton berbentuk Kosi bengong, bukan spinner generik. Denah memiliki skeleton berupa kotak abu bergelombang lembut.

---

## 11. Struktur Proyek

```
src/
  app/
    (marketing)/page.tsx            # landing
    denah/page.tsx
    game/page.tsx, game/[slug]/page.tsx
    lobi/baru/page.tsx, lobi/[kode]/page.tsx
    booking/[kode]/page.tsx
    masuk/page.tsx, akun/page.tsx
    admin/(layout, page, game, meja)
    api/health/route.ts
  components/
    denah/ (FloorMap, Station, StationSheet, TimeBar, GameFilter)
    lobi/ (MemberAvatars, QuorumBar, ReactionTray, ShareCard)
    game/ (GameCard, GameCarousel, GameGallery)
    ui/ (Sticker, Button, Sheet, Marquee, Kosi)
  lib/
    supabase/ (client.ts, server.ts, middleware.ts)
    realtime/ (venueChannel.ts, lobbyChannel.ts, store.ts)
    time/ (serverClock.ts, countdown.ts)
    domain/ (stationStatus.ts, queueEstimate.ts, codes.ts)
  styles/ (tokens.css, animations.css)
supabase/
  migrations/ (0001_schema.sql, 0002_rls.sql, 0003_rpc.sql, 0004_cron.sql, 0005_seed.sql)
```

Pemisahan penting: `lib/domain/stationStatus.ts` adalah fungsi murni (input: sesi, hold, booking, waktu; output: status) sehingga mudah diuji unit.

---

## 12. Keamanan dan Kualitas

- Semua penentuan penting (siapa menang slot, kuorum, kedaluwarsa) di database/RPC, **tidak** di klien.
- Kunci `service_role` tidak pernah masuk bundel klien; hanya `anon key` publik.
- Validasi input dengan Zod pada Server Action; sanitasi nickname (maks 16 karakter, tanpa HTML, filter kata kasar sederhana).
- Admin diverifikasi di server (middleware + `is_admin()` di RLS), bukan hanya menyembunyikan tombol.
- Kode lobi acak kriptografis, alfabet tanpa karakter ambigu (`ABCDEFGHJKMNPQRSTUVWXYZ23456789`), panjang 6.
- Aksesibilitas: kontras teks minimal 4,5:1, status denah tidak hanya warna (ada ikon dan label teks), navigasi keyboard pada denah (panah untuk pindah stasiun, Enter untuk memilih), `aria-live="polite"` untuk perubahan status penting.
- Pengujian: unit test fungsi domain (Vitest), uji RPC booking konkuren dengan dua koneksi, satu E2E Playwright (buat lobi, gabung dari konteks kedua, kunci meja).

---

## 13. Data Seed untuk Demo

- 12 stasiun: 6 Reguler (PS4/PS5), 2 VIP, 4 Meja Board Game.
- 18 game: PS (FC 26, Tekken 8, EA Sports UFC, It Takes Two, Overcooked 2, Mortal Kombat 1, Crash Team Racing, Mario-style platformer yang tersedia di PS, dst.) dan board game (Catan, Uno, Monopoly, Codenames, Exploding Kittens, Werewolf, Jenga, dst.). Judul dan cover memakai **gambar sendiri/lisensi bebas atau tangkapan promosi resmi yang dikreditkan**, bukan mengambil gambar acak dari internet.
- Skrip seed membuat sesi acak dengan `ends_at` bervariasi agar denah langsung terlihat "hidup".
- **Mode Demo Expo:** tombol tersembunyi di admin (`/admin?demo=1`) yang menjalankan simulasi: stasiun berganti status tiap beberapa detik dan anggota bot masuk lobi, sehingga booth tetap hidup walau pengunjung sedikit.

---

## 14. Rencana Kerja (15 sampai 31 Desember 2026)

| Tanggal | Fokus |
| --- | --- |
| 15 sampai 17 Des | Setup proyek, token desain, skema DB, RLS, seed, Auth |
| 18 sampai 21 Des | Denah live (render, status, Realtime), bottom sheet |
| 22 sampai 24 Des | Booking + RPC, katalog game, detail game |
| 25 sampai 27 Des | Lobi Main (buat, gabung, siap, kunci), antrean |
| 28 sampai 29 Des | Admin, landing, animasi, optimasi performa |
| 30 Des | QA di HP asli, perbaikan bug, video showcase, poster |
| 31 Des | Deploy final (Vercel), kumpul tugas, cadangan |

Untuk paket pengumpulan lomba: **link landing page**, **video showcase** (fitur dan UMKM), **poster karya**, dan **Google Form pendaftaran tim**. Draf alur video: 5 detik masalah ("penuh lagi?"), 20 detik denah live, 20 detik lobi dua HP, 10 detik penutup.

---

## 15. Tiket Pengerjaan

Prioritas: **P0** wajib demo, **P1** penting, **P2** bila waktu ada. Estimasi dalam jam kerja.

### Epic A: Fondasi

**MK-001 · Inisialisasi proyek** (P0, 2 jam) Buat Next.js App Router + TypeScript + Tailwind v4, ESLint, Prettier, alias `@/`. Deploy awal ke Vercel. *Kriteria:* build hijau, preview URL aktif, env var Supabase terpasang.

**MK-002 · Design tokens dan font** (P0, 3 jam) Definisikan palet, radius, bayangan keras, dan skala tipografi di `tokens.css`; muat Bagel Fat One, Instrument Sans, DM Mono lewat `next/font`. *Kriteria:* halaman gaya (`/_styleguide`) menampilkan semua token; tidak ada font fallback sistem terlihat saat load (tanpa FOUT yang mengganggu).

**MK-003 · Komponen UI dasar** (P0, 5 jam) Button, Sticker (kartu miring bersayap), Sheet, Badge status, Marquee, Kosi SVG dengan 4 ekspresi. *Kriteria:* semua komponen punya varian dan state fokus terlihat; lolos kontras 4,5:1.

**MK-004 · Skema DB, RLS, dan migrasi** (P0, 5 jam) Implementasi skema bagian 7, RLS, view `station_busy`, trigger profil. *Kriteria:* pengguna anon tidak bisa membaca `bookings`; pengguna biasa tidak bisa mengubah `role`; migrasi bisa dijalankan dari nol.

**MK-005 · Seed data demo** (P0, 3 jam) 12 stasiun, 18 game, sesi acak. Upload cover ke Storage dengan blurDataURL. *Kriteria:* satu perintah mengisi database; denah langsung terlihat beragam statusnya.

### Epic B: Autentikasi

**MK-010 · Klien Supabase SSR dan middleware** (P0, 3 jam) `@supabase/ssr` untuk server/klien, middleware menyegarkan sesi, proteksi rute `/akun` dan `/admin`. *Kriteria:* refresh halaman tidak menghilangkan login; rute admin menolak non-admin (redirect).

**MK-011 · Halaman masuk** (P0, 4 jam) Magic link, Google OAuth, tombol "Masuk sebagai tamu" (anonymous). *Kriteria:* tamu bisa membuat dan bergabung lobi; error ditampilkan ramah ("Linknya sudah kedaluwarsa, minta lagi ya").

**MK-012 · Upgrade tamu ke akun** (P1, 2 jam) `linkIdentity` dari halaman akun, data tamu terbawa. *Kriteria:* booking dan lobi tamu tetap ada setelah upgrade.

**MK-013 · Profil dan pemilih avatar Kosi** (P1, 3 jam) Edit nama panggilan dan avatar (8 pilihan). *Kriteria:* perubahan tampil real-time di lobi aktif.

### Epic C: Denah Live

**MK-020 · Fungsi status stasiun** (P0, 3 jam) Implementasi `stationStatus.ts` murni + unit test untuk semua status dan batas 10 menit. *Kriteria:* 100 persen cabang teruji; tidak ada akses ke jam sistem langsung (waktu diinjeksi).

**MK-021 · Render denah SVG** (P0, 8 jam) Grid 24x16, stasiun per tipe (bentuk berbeda: TV+sofa, VIP kamar, meja bundar), pintu dan kasir sebagai pengganti "layar" bioskop, legenda status. *Kriteria:* tampil sempurna dari 360 px sampai desktop; `React.memo` per stasiun; render awal di bawah 50 ms.

**MK-022 · Jam server dan timer global** (P0, 3 jam) `server_time()` RPC, offset klien, satu ticker global dengan subscriber. *Kriteria:* selisih timer antar dua HP kurang dari 1 detik; tidak ada interval per stasiun.

**MK-023 · Channel `venue:main` dan store** (P0, 6 jam) Subscribe Postgres Changes, store `useSyncExternalStore`, rekonsiliasi saat reconnect, penutupan saat tab tersembunyi. *Kriteria:* admin mengubah status, denah di HP lain berubah dalam kurang dari 1 detik; mengubah 1 stasiun hanya me-render 1 komponen (dicek React Profiler).

**MK-024 · Bottom sheet detail stasiun** (P0, 6 jam) Gestur drag, snap 3 titik, isi: foto, harga, game terpasang berupa gambar kecil, sisa waktu, CTA. *Kriteria:* gestur 60 fps; bisa ditutup dengan swipe dan tombol Esc.

**MK-025 · Bar pilih waktu** (P0, 4 jam) Pilih tanggal, jam, durasi; denah menampilkan ketersediaan slot lewat query `tstzrange`. *Kriteria:* mengganti slot memperbarui denah kurang dari 300 ms; slot lampau dinonaktifkan.

**MK-026 · Filter berdasarkan game** (P1, 3 jam) Pilih game, stasiun yang tidak punya memudar. *Kriteria:* transisi opacity halus; tombol reset jelas.

**MK-027 · Aksesibilitas denah** (P1, 3 jam) Navigasi panah, label ARIA, ikon status selain warna, `aria-live`. *Kriteria:* seluruh alur pilih stasiun bisa dilakukan hanya dengan keyboard.

### Epic D: Booking dan Antrean

**MK-030 · RPC `create_booking`** (P0, 5 jam) Validasi, insert, terjemahan error bentrok. *Kriteria:* uji konkuren dua klien pada slot sama: tepat satu berhasil, satu menerima pesan ramah.

**MK-031 · Alur booking UI + tiket** (P0, 6 jam) Konfirmasi, tiket `/booking/[kode]` dengan QR, animasi "tiket tercetak". *Kriteria:* tiket bisa dibuka offline setelah pertama dimuat (cache SW).

**MK-032 · Batalkan booking** (P1, 2 jam) Batas 30 menit sebelum mulai; memicu `promote_queue`. *Kriteria:* antrean teratas mendapat hold segera setelah pembatalan.

**MK-033 · Antrean: masuk, posisi, estimasi** (P0, 6 jam) Tabel `queue_entries`, perhitungan estimasi dari `ends_at` stasiun yang cocok, tampilan posisi live. *Kriteria:* posisi turun otomatis saat orang di depan keluar; estimasi masuk akal (diuji dengan data seed).

**MK-034 · `promote_queue`, hold 5 menit, `claim_hold`** (P0, 6 jam) Koordinasi `for update skip locked`, hitung mundur hold di klien, notifikasi real-time. *Kriteria:* dua stasiun kosong bersamaan tidak memanggil orang yang sama dua kali; hold kedaluwarsa memanggil antrean berikutnya.

**MK-035 · pg\_cron `expire_stuff`** (P0, 2 jam) Jadwal tiap menit. *Kriteria:* hold, lobi, dan sesi melewati batas ditutup tanpa campur tangan manual.

### Epic E: Lobi Main

**MK-040 · RPC lobi** (P0, 6 jam) `create_lobby`, `join_lobby`, `set_ready`, `get_lobby`, kode acak unik. *Kriteria:* gabung dua kali tidak membuat anggota ganda; lobi penuh dan kedaluwarsa ditolak dengan pesan jelas.

**MK-041 · Halaman buat lobi** (P0, 4 jam) Pilih game, jam, kuorum; hasilkan link dan QR; tombol bagikan (Web Share API ke WhatsApp). *Kriteria:* link terbuka langsung ke lobi dengan nama game dan jam tampil.

**MK-042 · Ruang lobi real-time** (P0, 8 jam) Channel `lobby:{kode}`: anggota, status siap, bar kuorum, Presence online, reaksi Broadcast. *Kriteria:* teman masuk di HP kedua muncul di HP pertama dalam kurang dari 1 detik dengan animasi lompat; reaksi tidak menulis ke database.

**MK-043 · Gabung lewat link sebagai tamu** (P0, 3 jam) Alur: buka link, pilih nama dan avatar, masuk (anonymous auth otomatis). *Kriteria:* dari scan QR sampai masuk lobi kurang dari 15 detik.

**MK-044 · RPC `lock_lobby` dan tiket kelompok** (P0, 6 jam) Transaksi atomik: cek kuorum, pilih stasiun terbaik, buat booking, kunci lobi. *Kriteria:* tombol hanya aktif untuk host saat kuorum terpenuhi; semua anggota otomatis dialihkan ke tiket kelompok; bila tidak ada stasiun cocok, host mendapat saran waktu terdekat.

**MK-045 · Kedaluwarsa dan pembersihan lobi** (P1, 2 jam) Lobi tidak terkunci dalam 2 jam menjadi `expired`; tampilan lobi kedaluwarsa ramah. *Kriteria:* halaman lobi lama menampilkan "Lobi ini sudah bubar" plus tombol buat baru.

### Epic F: Katalog Game

**MK-050 · Halaman katalog dan filter klien** (P0, 5 jam) Payload JSON kecil ter-cache, filter platform, pemain, genre, pencarian debounce. *Kriteria:* filter instan tanpa request jaringan; payload kurang dari 30 KB gzip.

**MK-051 · Carousel kartu bertingkat** (P0, 6 jam) Kartu tengah membesar, kartu samping miring dengan perspektif ringan, gestur geser, warna aksen per game. *Kriteria:* 60 fps; hanya 5 kartu di DOM sekaligus (virtualisasi sederhana).

**MK-052 · Detail game dengan galeri** (P0, 5 jam) Gambar utama, galeri 3 gambar (swipe), info pemain/durasi/usia, daftar stasiun yang memiliki game ini dengan status live, tombol "Ajak teman main ini" (langsung membuat lobi dengan game terpilih). *Kriteria:* transisi shared element dari kartu; gambar blur-up.

### Epic G: Landing

**MK-060 · Hero dengan mini-denah hidup** (P0, 6 jam) Judul asimetris, stiker, mini-denah memakai komponen denah mode `compact` dan data real-time. *Kriteria:* LCP di bawah 2,0 s; mini-denah berdenyut dengan data asli.

**MK-061 · Section cara kerja, harga, FAQ, lokasi** (P1, 6 jam) Kartu harga tiga tipe, jam buka, peta lokasi statis, FAQ akordeon. *Kriteria:* semua teks bahasa santai, tanpa kalimat korporat; akordeon dapat diakses keyboard.

**MK-062 · Marquee dan tepi kertas bergerigi** (P2, 2 jam) *Kriteria:* hanya transform; berhenti pada reduced motion.

### Epic H: Admin

**MK-070 · Dashboard stasiun** (P0, 6 jam) Kartu stasiun dengan tombol Mulai, +30 menit, Selesai, Perawatan; optimistic UI. *Kriteria:* perubahan tampil di denah publik dalam kurang dari 1 detik; semua aksi lewat RPC admin.

**MK-071 · Check-in kode booking** (P1, 3 jam) Input kode atau scan kamera (BarcodeDetector bila tersedia, fallback ketik). *Kriteria:* check-in memulai sesi otomatis dengan durasi booking.

**MK-072 · CRUD game dan penempatan** (P1, 6 jam) Upload gambar ke Storage (kompresi klien, buat blurDataURL), pilih stasiun yang memasang game. *Kriteria:* perubahan memicu `revalidateTag` dan muncul di katalog publik dalam kurang dari 60 detik.

**MK-073 · Editor denah** (P2, 8 jam) Seret stasiun pada grid, simpan posisi. *Kriteria:* tidak ada tumpang tindih stasiun; perubahan langsung terlihat di denah publik.

**MK-074 · Statistik ringkas** (P2, 4 jam) Okupansi per jam 7 hari, game terpopuler. *Kriteria:* query lewat view teragregasi, tidak memperlambat halaman lain.

### Epic I: Animasi dan Polesan

**MK-080 · Sistem gerak** (P0, 5 jam) Token durasi/kurva, util `fadeBlurIn`, stagger, `LazyMotion`, dukungan reduced motion global. *Kriteria:* tidak ada animasi pada properti layout; semua animasi dapat dimatikan.

**MK-081 · View Transitions antar halaman** (P1, 4 jam) *Kriteria:* kartu game ke detail mulus; fallback fade pada browser tanpa dukungan.

**MK-082 · Kosi interaktif** (P1, 4 jam) Ekspresi per status ruangan, mata mengikuti sentuhan, kedip acak. *Kriteria:* CPU rendah (satu listener ter-throttle); tidak aktif saat tab tersembunyi.

**MK-083 · Skeleton dan state kosong** (P1, 3 jam) *Kriteria:* tidak ada layar putih di rute mana pun; pesan error dan kosong memakai Kosi.

### Epic J: Performa dan Kualitas

**MK-090 · Anggaran performa dan audit** (P0, 5 jam) Lighthouse CI, analisis bundle, cek 4G throttle pada HP kelas menengah. *Kriteria:* semua target bagian 9.1 tercapai; bundle tidak melewati batas.

**MK-091 · Service Worker** (P1, 4 jam) Precache aset statis, cache-first gambar, network-only data live. *Kriteria:* tidak pernah menampilkan status stasiun basi dari cache.

**MK-092 · Uji otomatis** (P1, 6 jam) Vitest fungsi domain, uji RPC konkuren, satu E2E Playwright lobi dua konteks. *Kriteria:* CI hijau sebelum deploy final.

**MK-093 · Keamanan dan rate limit** (P0, 3 jam) Periksa RLS dengan akun anon/user/admin, rate limit RPC, validasi Zod. *Kriteria:* daftar uji penetrasi sederhana (akses data orang lain, ubah role) semuanya gagal sebagaimana mestinya.

### Epic K: Pengumpulan dan Expo

**MK-100 · Mode Demo Expo** (P0, 4 jam) Simulasi stasiun dan bot lobi, tombol reset data demo. *Kriteria:* booth tampak hidup tanpa pengunjung; reset memulihkan data seed dalam satu klik.

**MK-101 · Video showcase** (P0, 5 jam) Sesuai alur bagian 14, rekam dari dua HP. *Kriteria:* durasi 60 detik, subtitle, menampilkan fitur inti dan UMKM.

**MK-102 · Poster karya** (P0, 5 jam) Konsep, fitur, dan kegunaan; memakai gaya stiker yang sama, QR ke landing page. *Kriteria:* ukuran sesuai ketentuan panitia; QR terbaca dari jarak 1 meter.

**MK-103 · Skrip demo juri 90 detik** (P0, 2 jam)

1. Buka denah, tunjukkan status live. 2) Pilih game, lihat stasiun cocok. 3) Buat lobi, scan QR dari HP kedua. 4) Avatar masuk, keduanya menekan Siap. 5) Kunci Meja, tiket muncul di kedua HP. *Kriteria:* diuji tiga kali berturut-turut tanpa kegagalan, ada rencana cadangan (hotspot dan akun tamu siap).

---

## 16. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Wi-Fi expo lambat | Realtime putus saat demo | Hotspot cadangan, indikator Live, rekonsiliasi otomatis, mode demo lokal |
| Waktu 16 hari mepet | Fitur tidak selesai | Prioritas P0 dulu; P2 dibuang tanpa ragu |
| Limit gratis Supabase | Koneksi realtime penuh | Maksimal 2 channel per klien, tutup channel saat tab tersembunyi, uji beban sederhana |
| Bentrok booking saat demo | Pengalaman buruk | Exclusion constraint + pesan error ramah + tombol reset demo |
| Hak cipta gambar game | Masalah penilaian | Pakai ilustrasi sendiri atau materi promosi resmi dengan kredit, atau cover bergaya ilustrasi sendiri |
| Animasi lag di HP lama | Kesan tidak optimal | Hanya properti transform/opacity, tombol "Mode Hemat" yang mematikan blur dan parallax, deteksi `deviceMemory` rendah menyalakannya otomatis |

---

## 17. Definition of Done

Sebuah tiket dianggap selesai bila: kriteria penerimaan terpenuhi, tidak ada error di konsol, diuji di minimal satu HP Android dan satu iPhone/Safari, lolos anggaran performa, aksesibel lewat keyboard, dan sudah ter-deploy ke preview Vercel.

---

## 18. Langkah Berikutnya

Urutan yang disarankan untuk memulai hari ini: MK-001, MK-004, MK-005, lalu MK-020 sampai MK-023 karena denah live adalah jantung demo. Setelah dokumen ini disetujui, saya dapat menuliskan migrasi SQL lengkap (RLS dan semua RPC), kode komponen denah, dan store real-time sebagai langkah berikutnya.
