# Rental.in — Sistem Pemantauan & Booking Meja PS4, PS5 VIP, dan Board Game

**Rental.in** adalah aplikasi web real-time untuk memantau ketersediaan meja/konsol, melihat katalog game terpasang, dan melakukan pemesanan (booking) slot bermain PlayStation 4, PlayStation 5 VIP Room, serta Board Game secara langsung dari ponsel maupun desktop tanpa harus datang dan mengantre di tempat.

---

## Progres Proyek Saat Ini: `61%`

| Modul / Fitur | Status | Keterangan |
| :--- | :---: | :--- |
| **Desain UI/UX, Animasi & Shader WebGL2** | Selesai | Hero `GradientASCII`, `LightRays`, `GooeyNav`, `GameCarousel`, `CountUp`, `FoldText`, `SplitText`, `RotatingText` |
| **Denah Meja Interaktif & Booking Slot** | Selesai | Denah Lantai 1 & 2 (`FloorMap`), `StationSheet` timeline jam `10.20–21.00 WIB`, kalkulasi pro-rata |
| **Katalog Game & Optimasi Aset** | Selesai | **66 judul game** (`9:16` AVIF/WebP), filter platform, detail game, cache aset 1 tahun |
| **Backend Supabase & API Routes** | Selesai | Skema PostgreSQL (`btree_gist`), `/api/bookings`, `/api/payments/*`, `/api/cron/expire`, `/api/time` |
| **Maskot Interaktif** | Selesai | `Kosi` (Rental.in) & `TalFoodMascot` (Tal.Food) dengan animasi jelly squish & idle acak |
| **Halaman Pesanan & Panel Admin** | Berjalan | Riwayat tiket tamu/akun (`/akun`, `/booking/[kode]`) & kontrol meja kasir (`/admin`) |
| **Tal.Food (Pesan Makanan & Minuman)** | Belum Dilanjut | Baru tersedia entry sidebar (`Segera`) dan maskot `TalFoodMascot`; menu, keranjang, dan transaksi belum dibangun |

---

## Kapasitas Studio, Tarif & Katalog Game

Studio **Rental.in** beroperasi setiap **Senin – Jumat, pukul 10.20 – 21.00 WIB** dengan total **20 unit/meja** yang terbagi ke dalam 2 lantai dan 3 zona:

| Lantai | Zona / Tipe | Jumlah Unit / Seat | Tarif | Fasilitas Utama |
| :--- | :--- | :---: | :--- | :--- |
| **Lantai 1** | **Reguler PS4** | **10 Unit** (`#1` – `#10`) | **Rp 8.000** / jam | Lesehan nyaman dengan bantal duduk, TV & stik PS4 |
| **Lantai 2** | **VIP Room PS5** | **4 Ruang Privat** | **Rp 20.000** / jam | Ruang privat ber-AC khusus PS5, TV besar, sofa empuk |
| **Lantai 1** | **Board Game** | **6 Meja Besar** (`Meja 1` – `Meja 6`) | **Rp 15.000** / meja / jam | Akses ke seluruh koleksi papan permainan studio |

- **Total Koleksi Game**: **66 judul** (mencakup **50 game PS4/PS5** dan **16 Board Game**), lengkap dengan informasi jumlah pemain (`1p`, `1–4p`, dll.), badge game baru, sinopsis, dan daftar meja yang kompatibel.

---

## Maskot & Identitas Visual

Aplikasi ini memiliki dua maskot interaktif yang dibangun dengan SVG vektor berlapis dan animasi `motion/react` (efek *jelly squish* 2-lapis serta ekspresi idle acak berdurasi panjang: `blink`, `lookLeft`, `lookRight`, `yawn`, `laugh`, `sad`, dan `angry`):

1. **Kosi (`src/components/ui/Kosi.tsx`)**
   - Maskot utama **Rental.in** bertema *gaming* dengan bodi squircle biru mengilap, telinga karakter, dan headset neon cyan.
   - Tampil di header navigasi, sidebar switcher, serta kartu game mode tipografi.
2. **TalFoodMascot (`src/components/ui/TalFoodMascot.tsx`)**
   - Maskot untuk fitur mendatang **Tal.Food** (layanan pemesanan makanan/minuman pendamping main) dengan desain squircle oranye-kuning dan topi koki.
   - Saat ini **Tal.Food** masih berstatus nonaktif (`Segera` / dicoret) di sidebar kanan karena pengembangan modul pemesanan makanan belum dilanjutkan.

---

## Desain UI/UX & Teknologi Animasi

Seluruh antarmuka mengusung tema **Dark Studio** (`#0B0C10`) dengan aksen biru-cyan (`#38BDF8` / `#7FE3FF`), border tipis `1px`, dan efek kedalaman bertahap:

- **WebGL2 Shaders**:
  - `GradientASCII`: Latar belakang hero interaktif berbasis karakter ASCII dinamis yang merespons kursor dan gelombang klik (`horizon` shape, `dpr={1.25}`).
  - `LightRays`: Efek sinar volumetrik di belakang pricelist beranda dan halaman subpage, di-feather halus dengan `maskImage` gradasi vertikal serta dibatasi *pixel budget* (`1.1e6`) agar ringan di GPU.
- **Navigasi & Interaksi**:
  - `GooeyNav`: Pill navigasi melingkar dengan efek cairan *gooey* (desktop di atas, mobile sebagai *bottom dock* mengambang yang ter-portal ke `document.body`).
  - Sidebar kanan ter-portal dengan animasi blur latar belakang yang melambat halus (`backdropFilter: blur(10px)`).
- **Mikro-animasi & Tipografi**:
  - `FoldText`, `SplitText`, `RotatingText`: Animasi teks hero berbasis GSAP dan Motion.
  - `CountUp`: Penghitung angka tarif otomatis saat masuk viewport (`easing="expo"`, format `Rp 8.000`).
  - `GameCarousel`: Kipas kartu melingkar tak terbatas dengan fisika momentum drag, *pointer capture*, dan efek suara klik mekanikal Web Audio API.
  - `SpecularButton`, `SlideCommit`, `FadeContent`: Tombol kilau spekular, konfirmasi geser pembayaran, dan transisi halaman.

---

## Sistem, Logika & Algoritma Inti

### 1. Algoritma Validasi Jadwal & Anti-Bentrok (`tsrange`)
- Setiap pemesanan disimpan dengan rentang waktu PostgreSQL `tsrange` (`during`).
- Di database (`supabase/migrations/0001_schema.sql`), tabel `bookings` dilindungi constraint **`EXCLUDE USING gist (station_id WITH =, during WITH &&)`** untuk status aktif (`pending`, `confirmed`, `checked_in`), sehingga secara matematis dua booking tidak mungkin bentrok pada meja dan jam yang sama.
- Di sisi frontend (`StationSheet.tsx`), slot terisi dan sesi aktif digabung menjadi `busyIntervals` untuk memvalidasi input jam manual (`10.20–21.00 WIB`) secara real-time sebelum request dikirim.

### 2. Algoritma Kalkulasi Tarif Pro-Rata per Menit
- Tarif dihitung berdasarkan durasi aktual bermain dalam menit:
  $$\text{Total Harga} = \text{round}\left(\frac{\text{Durasi (menit)}}{60} \times \text{Tarif per Jam}\right)$$
- Mendukung durasi fleksibel (tidak terpaku kelipatan 1 jam penuh) selama berada dalam jam operasional studio.

### 3. Batas Waktu Pembayaran (10 Menit) & Sinkronisasi Waktu Server
- Booking baru berstatus `pending` dan memiliki `expires_at = created_at + 10 menit`.
- Klien menyinkronkan jam lokal dengan server melalui `/api/time` untuk mencegah selisih jam perangkat pengguna (WIB).
- Endpoint `/api/cron/expire` secara berkala membatalkan booking `pending` yang melewati `expires_at` agar meja langsung kembali berstatus `Kosong`.

### 4. Optimasi Performa & Memori
- **Cover Game**: 136 aset (`public/covers/*.webp` & `.avif`, total ~7.25 MB, rata-rata ~56 KB) dimuat dengan `loading="lazy"`, `decoding="async"`, dan header `Cache-Control: public, max-age=31536000, immutable`.
- **Rendering Carousel**: Menghapus duplikasi layer gambar blur di setiap `GameCard` dan membatasi `contain: layout style paint` serta pixel budget WebGL2 sehingga penggunaan memori browser tetap rendah saat menggeser carousel.

---

## Arsitektur Sistem & Flowchart

### Diagram Alur Pemesanan (User Booking Flow)

```mermaid
flowchart TD
    A["Buka Rental.in (/)"] --> B["Pilih Meja di Denah Live (/denah)"]
    B --> C["Buka StationSheet (Pilih Hari & Jam 10.20-21.00 WIB)"]
    C --> D{"Cek Bentrok & Jam Valid?"}
    D -- "Tidak" --> C
    D -- "Ya" --> E{"Identitas Tamu / Akun Ada?"}
    E -- "Belum" --> F["Isi Nama & WhatsApp (AuthModal)"]
    F --> G["POST /api/bookings (Status: pending, TTL 10 Menit)"]
    E -- "Sudah" --> G
    G --> H["Halaman Checkout & Struk (/booking/[kode])"]
    H --> I{"Bayar Sebelum 10 Menit?"}
    I -- "Ya (Bayar / Konfirmasi)" --> J["Status: confirmed -> Tiket & QR Check-in Aktif"]
    I -- "Lewat 10 Menit" --> K["/api/cron/expire -> Status: expired (Meja Kosong Lagi)"]
```

### Diagram Urutan Transaksi & Real-Time Sync

```mermaid
sequenceDiagram
    actor User
    participant UI as "Next.js Client (VenueProvider)"
    participant API as "Next.js API (/api/bookings & /api/payments)"
    participant DB as "Supabase PostgreSQL (btree_gist + Realtime)"

    User->>UI: Pilih meja & jam main di StationSheet
    UI->>API: POST /api/bookings (stationId, startIso, endIso)
    API->>DB: Insert booking (validasi EXCLUDE USING gist)
    alt Jadwal bentrok
        DB-->>API: Constraint violation (23P01)
        API-->>UI: 409 Conflict (Slot sudah terisi)
    else Jadwal tersedia
        DB-->>API: Booking pending + kode 10 karakter
        API-->>UI: Redirect ke /booking/[kode]
        User->>API: POST /api/payments/create (metode pembayaran)
        API-->>UI: Detail pembayaran + countdown 10 menit
        DB-->>UI: Realtime broadcast perubahan status ke semua klien
    end
```

### Skema Relasi Data Utama (ER Diagram)

```mermaid
erDiagram
    STATIONS ||--o{ BOOKINGS : "memiliki"
    STATIONS ||--o{ SESSIONS : "menjalankan"
    STATIONS ||--o{ STATION_GAMES : "memasang"
    GAMES ||--o{ STATION_GAMES : "terpasang_di"
    BOOKINGS ||--o| SESSIONS : "memulai"

    STATIONS {
        uuid id PK
        text name
        text type "reguler | vip | board"
        int floor "1 | 2"
        int hourly_rate
        boolean is_maintenance
    }
    GAMES {
        uuid id PK
        text slug
        text title
        text platform "PS4 | PS5 | Board"
        int players_min
        int players_max
    }
    BOOKINGS {
        uuid id PK
        text code
        uuid station_id FK
        tsrange during "EXCLUDE USING gist"
        text status "pending | confirmed | checked_in | completed | expired"
        int total_price
        timestamptz expires_at
    }
```

---

## Peta Rute Halaman & API

### Halaman Frontend
- `/` — Beranda (Hero `GradientASCII`, `GameCarousel`, Pricelist `CountUp` + `LightRays`, `FloorMap` ringkas, FAQ & Lokasi)
- `/denah` — Denah Meja Live (Filter Reguler/VIP/Board Game, filter game terpasang, pilih hari)
- `/game` — Katalog 66 Game (Pencarian & filter platform)
- `/game/[slug]` — Detail Game & daftar meja yang cocok
- `/booking/[kode]` — Halaman Checkout, 9 metode pembayaran (QRIS, GoPay, DANA, ShopeePay, OVO, BCA, Mandiri, BRI, BNI), timer 10 menit, dan struk QR
- `/akun` — Riwayat pesanan pada perangkat/akun pengguna
- `/admin` — Panel kontrol meja untuk kasir/admin

### API Route Handlers
- `GET / POST /api/bookings` — Ambil jadwal/pesanan dan buat booking baru dengan proteksi guest cookie
- `POST /api/payments/create` — Inisiasi pembayaran booking
- `POST /api/payments/webhook` — Verifikasi webhook pembayaran
- `GET /api/cron/expire` — Pembersihan otomatis booking `pending` yang kedaluwarsa
- `GET /api/time` — Sinkronisasi waktu server WIB
- `GET /auth/callback` — Callback autentikasi Supabase Auth

---

## Menjalankan Proyek Secara Lokal

1. **Instal dependensi**:
   ```bash
   npm install
   ```
2. **Siapkan environment variables** di `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
   ```
3. **Jalankan server pengembangan**:
   ```bash
   npm run dev
   ```
4. **Verifikasi lint dan production build**:
   ```bash
   npm run lint
   npm run build
   ```
