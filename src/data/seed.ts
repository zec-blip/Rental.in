import coversGenerated from "./covers.generated.json";
import type {
  Game,
  Lobby,
  QueueEntry,
  Station,
  StationBookingSlot,
  StationSession,
} from "@/types/rentalin";

const GENERATED_COVERS = coversGenerated as Record<
  string,
  {
    cover_url: string;
    blur: string;
    cover_mode: "official_art" | "typography";
  }
>;

// 2-Floor Layout:
// Lantai 1: 10 compact Reguler PS4 (lesehan) + 4 Meja Board Game
// Lantai 2: 4 large private VIP Rooms (PS5 exclusive)
export const SEED_STATIONS: Station[] = [
  // Lantai 1 — 10 Reguler PS4 (compact screen + lesehan, 2 rows of 5)
  { id: "st-1", name: "PS4 #1", type: "reguler", floor: 1, console: "PS4", capacity: 2, price_per_hour: 8000, grid_x: 2, grid_y: 5, grid_w: 6, grid_h: 4, is_active: true },
  { id: "st-2", name: "PS4 #2", type: "reguler", floor: 1, console: "PS4", capacity: 2, price_per_hour: 8000, grid_x: 9, grid_y: 5, grid_w: 6, grid_h: 4, is_active: true },
  { id: "st-3", name: "PS4 #3", type: "reguler", floor: 1, console: "PS4", capacity: 2, price_per_hour: 8000, grid_x: 16, grid_y: 5, grid_w: 6, grid_h: 4, is_active: true },
  { id: "st-4", name: "PS4 #4", type: "reguler", floor: 1, console: "PS4", capacity: 2, price_per_hour: 8000, grid_x: 23, grid_y: 5, grid_w: 6, grid_h: 4, is_active: true },
  { id: "st-5", name: "PS4 #5", type: "reguler", floor: 1, console: "PS4", capacity: 2, price_per_hour: 8000, grid_x: 30, grid_y: 5, grid_w: 6, grid_h: 4, is_active: true },
  { id: "st-6", name: "PS4 #6", type: "reguler", floor: 1, console: "PS4", capacity: 2, price_per_hour: 8000, grid_x: 2, grid_y: 11, grid_w: 6, grid_h: 4, is_active: true },
  { id: "st-7", name: "PS4 #7", type: "reguler", floor: 1, console: "PS4", capacity: 2, price_per_hour: 8000, grid_x: 9, grid_y: 11, grid_w: 6, grid_h: 4, is_active: true },
  { id: "st-8", name: "PS4 #8", type: "reguler", floor: 1, console: "PS4", capacity: 2, price_per_hour: 8000, grid_x: 16, grid_y: 11, grid_w: 6, grid_h: 4, is_active: true },
  { id: "st-9", name: "PS4 #9", type: "reguler", floor: 1, console: "PS4", capacity: 2, price_per_hour: 8000, grid_x: 23, grid_y: 11, grid_w: 6, grid_h: 4, is_active: true },
  { id: "st-10", name: "PS4 #10", type: "reguler", floor: 1, console: "PS4", capacity: 2, price_per_hour: 8000, grid_x: 30, grid_y: 11, grid_w: 6, grid_h: 4, is_active: true },

  // Lantai 1 — 6 Large Board Game Tables (2 rows of 3)
  { id: "st-11", name: "Meja Board 1", type: "board", floor: 1, console: "Board", capacity: 4, price_per_hour: 15000, grid_x: 2, grid_y: 19, grid_w: 11, grid_h: 6, is_active: true },
  { id: "st-12", name: "Meja Board 2", type: "board", floor: 1, console: "Board", capacity: 6, price_per_hour: 15000, grid_x: 14, grid_y: 19, grid_w: 11, grid_h: 6, is_active: true },
  { id: "st-13", name: "Meja Board 3", type: "board", floor: 1, console: "Board", capacity: 6, price_per_hour: 15000, grid_x: 26, grid_y: 19, grid_w: 11, grid_h: 6, is_active: true },
  { id: "st-14", name: "Meja Board 4", type: "board", floor: 1, console: "Board", capacity: 6, price_per_hour: 15000, grid_x: 2, grid_y: 26, grid_w: 11, grid_h: 6, is_active: true },
  { id: "st-19", name: "Meja Board 5", type: "board", floor: 1, console: "Board", capacity: 8, price_per_hour: 18000, grid_x: 14, grid_y: 26, grid_w: 11, grid_h: 6, is_active: true },
  { id: "st-20", name: "Meja Board 6", type: "board", floor: 1, console: "Board", capacity: 8, price_per_hour: 18000, grid_x: 26, grid_y: 26, grid_w: 11, grid_h: 6, is_active: true },

  // Lantai 2 — 4 Large Private VIP Rooms (PS5 Exclusive)
  { id: "st-15", name: "VIP Room A", type: "vip", floor: 2, console: "PS5", capacity: 6, price_per_hour: 20000, grid_x: 2, grid_y: 5, grid_w: 16, grid_h: 9, is_active: true },
  { id: "st-16", name: "VIP Room B", type: "vip", floor: 2, console: "PS5", capacity: 6, price_per_hour: 20000, grid_x: 20, grid_y: 5, grid_w: 16, grid_h: 9, is_active: true },
  { id: "st-17", name: "VIP Room C", type: "vip", floor: 2, console: "PS5", capacity: 6, price_per_hour: 20000, grid_x: 2, grid_y: 16, grid_w: 16, grid_h: 9, is_active: true },
  { id: "st-18", name: "VIP Room D", type: "vip", floor: 2, console: "PS5", capacity: 8, price_per_hour: 25000, grid_x: 20, grid_y: 16, grid_w: 16, grid_h: 9, is_active: true },
];

export const RAW_SEED_GAMES: Game[] = [
  // 19.1 Rilisan 2026 (8 judul)
  { id: "gm-1", slug: "gta-vi", title: "Grand Theft Auto VI", platform: "PS5", platforms: ["PS5"], genre: ["Aksi", "Dunia Terbuka"], players_min: 1, players_max: 1, duration_min: 60, released_at: "Nov 2026", is_new: true, age_rating: "18+", cover_url: "/covers/gta-vi.webp", blurb: "Kembali ke Vice City dan Leonida bersama Jason dan Lucia dalam kisah kriminal berskala besar.", accent: "#FF375F" },
  { id: "gm-2", slug: "marvels-wolverine", title: "Marvel's Wolverine", platform: "PS5", platforms: ["PS5"], genre: ["Aksi", "Petualangan"], players_min: 1, players_max: 1, duration_min: 60, released_at: "Sep 2026", is_new: true, age_rating: "18+", cover_url: "/covers/marvels-wolverine.webp", blurb: "Petualangan solo Logan dari Insomniac Games dengan pertarungan jarak dekat yang brutal.", accent: "#D97706" },
  { id: "gm-3", slug: "resident-evil-requiem", title: "Resident Evil Requiem", platform: "PS5", platforms: ["PS5"], genre: ["Horor", "Aksi"], players_min: 1, players_max: 1, duration_min: 60, released_at: "Feb 2026", age_rating: "18+", cover_url: "/covers/resident-evil-requiem.webp", blurb: "Entri terbaru seri horor Capcom dengan ketegangan bergaya sinematik.", accent: "#DC2626" },
  { id: "gm-4", slug: "cod-mw4", title: "Call of Duty: Modern Warfare 4", platform: "PS5", platforms: ["PS5"], genre: ["FPS"], players_min: 1, players_max: 1, duration_min: 45, released_at: "Okt 2026", is_new: true, age_rating: "18+", cover_url: "/covers/cod-mw4.webp", blurb: "Perang di Semenanjung Korea dengan kampanye, multiplayer online, dan mode ekstraksi DMZ.", accent: "#EF4444" },
  { id: "gm-5", slug: "007-first-light", title: "007 First Light", platform: "PS5", platforms: ["PS5"], genre: ["Aksi", "Siluman"], players_min: 1, players_max: 1, duration_min: 60, released_at: "Mei 2026", age_rating: "16+", cover_url: "/covers/007-first-light.webp", blurb: "Kisah awal James Bond dari IO Interactive dengan aksi dan penyusupan.", accent: "#64748B" },
  { id: "gm-6", slug: "saros", title: "Saros", platform: "PS5", platforms: ["PS5"], genre: ["Aksi", "Penembak Roguelike"], players_min: 1, players_max: 1, duration_min: 50, released_at: "2026", age_rating: "16+", cover_url: "/covers/saros.webp", blurb: "Penembak roguelike dari Housemarque dengan pertempuran yang cepat dan padat.", accent: "#0284C7" },
  { id: "gm-7", slug: "pragmata", title: "Pragmata", platform: "PS5", platforms: ["PS5"], genre: ["Aksi", "Fiksi Ilmiah"], players_min: 1, players_max: 1, duration_min: 60, released_at: "Apr 2026", age_rating: "16+", cover_url: "/covers/pragmata.webp", blurb: "Petualangan fiksi ilmiah dari Capcom dengan latar luar angkasa.", accent: "#38BDF8" },
  { id: "gm-8", slug: "hades-ii", title: "Hades II", platform: "PS5", platforms: ["PS5"], genre: ["Roguelike", "Aksi"], players_min: 1, players_max: 1, duration_min: 45, released_at: "Apr 2026", age_rating: "12+", cover_url: "/covers/hades-ii.webp", blurb: "Menembus dunia bawah sebagai Melinoë dalam sekuel roguelike dari Supergiant Games.", accent: "#10B981" },

  // 19.2 Olahraga dan Balap (8 judul)
  { id: "gm-9", slug: "fc-27", title: "EA Sports FC 27", platform: "PS5", platforms: ["PS4", "PS5"], genre: ["Sepak Bola"], players_min: 1, players_max: 4, duration_min: 30, released_at: "Sep 2026", is_new: true, local_coop: true, age_rating: "3+", cover_url: "/covers/fc-27.webp", blurb: "Edisi musim 2026/27 untuk duel 1v1 maupun 2v2 dalam satu layar.", accent: "#6C3CE9" },
  { id: "gm-10", slug: "efootball", title: "eFootball", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Sepak Bola"], players_min: 1, players_max: 2, duration_min: 30, released_at: "Rutin diperbarui", local_coop: true, age_rating: "3+", cover_url: "/covers/efootball.webp", blurb: "Sepak bola kompetitif yang ringan dan cepat, cocok untuk pertandingan singkat.", accent: "#19B5A5" },
  { id: "gm-11", slug: "nba-2k27", title: "NBA 2K27", platform: "PS5", platforms: ["PS5"], genre: ["Basket"], players_min: 1, players_max: 4, duration_min: 40, released_at: "Sep 2026", is_new: true, local_coop: true, age_rating: "3+", cover_url: "/covers/nba-2k27.webp", blurb: "Edisi basket terbaru dengan pertandingan cepat dan mode 2v2 bersama teman.", accent: "#3454D1" },
  { id: "gm-12", slug: "wwe-2k26", title: "WWE 2K26", platform: "PS5", platforms: ["PS5"], genre: ["Gulat"], players_min: 1, players_max: 4, duration_min: 30, released_at: "Mar 2026", local_coop: true, age_rating: "16+", cover_url: "/covers/wwe-2k26.webp", blurb: "Lebih dari 400 pegulat dan legenda, dengan tipe pertandingan baru seperti I Quit dan Dumpster.", accent: "#E11D48" },
  { id: "gm-13", slug: "ufc-5", title: "EA Sports UFC 5", platform: "PS5", platforms: ["PS5"], genre: ["Olahraga Bertarung"], players_min: 1, players_max: 2, duration_min: 25, released_at: "2023", local_coop: true, age_rating: "18+", cover_url: "/covers/ufc-5.webp", blurb: "Duel MMA realistis dengan kerusakan yang terlihat langsung pada petarung.", accent: "#DC2626" },
  { id: "gm-14", slug: "f1-25", title: "F1 25: 2026 Season Edition", platform: "PS5", platforms: ["PS5"], genre: ["Balap"], players_min: 1, players_max: 2, duration_min: 30, released_at: "Jun 2026", local_coop: true, age_rating: "3+", cover_url: "/covers/f1-25.webp", blurb: "Musim F1 2026 dengan tim Audi dan Cadillac serta sirkuit baru MADRING di Madrid.", accent: "#EF4444" },
  { id: "gm-15", slug: "gran-turismo-7", title: "Gran Turismo 7", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Balap", "Simulasi"], players_min: 1, players_max: 2, duration_min: 30, released_at: "2022", local_coop: true, age_rating: "3+", cover_url: "/covers/gran-turismo-7.webp", blurb: "Simulator balap dengan ratusan mobil dan mode layar terbagi untuk dua pemain.", accent: "#2563EB" },
  { id: "gm-16", slug: "forza-horizon-5", title: "Forza Horizon 5", platform: "PS5", platforms: ["PS5"], genre: ["Balap", "Dunia Terbuka"], players_min: 1, players_max: 1, duration_min: 45, released_at: "2025 (PS5)", age_rating: "3+", cover_url: "/covers/forza-horizon-5.webp", blurb: "Balapan bebas di Meksiko dengan ratusan mobil; multiplayer berjalan online.", accent: "#FF375F" },

  // 19.3 Game Bertarung (5 judul)
  { id: "gm-17", slug: "tekken-8", title: "Tekken 8", platform: "PS5", platforms: ["PS5"], genre: ["Fighting"], players_min: 1, players_max: 2, duration_min: 20, released_at: "2024", local_coop: true, age_rating: "12+", cover_url: "/covers/tekken-8.webp", blurb: "Duel 3D yang agresif dengan efek pukulan yang dramatis.", accent: "#F45B69" },
  { id: "gm-18", slug: "street-fighter-6", title: "Street Fighter 6", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Fighting"], players_min: 1, players_max: 2, duration_min: 20, released_at: "2023", local_coop: true, age_rating: "12+", cover_url: "/covers/street-fighter-6.webp", blurb: "Duel 2D modern dengan pilihan kontrol klasik maupun modern.", accent: "#FF5A3C" },
  { id: "gm-19", slug: "mortal-kombat-1", title: "Mortal Kombat 1", platform: "PS5", platforms: ["PS5"], genre: ["Fighting"], players_min: 1, players_max: 2, duration_min: 20, released_at: "2023", local_coop: true, age_rating: "18+", cover_url: "/covers/mortal-kombat-1.webp", blurb: "Alur cerita baru dengan sistem Kameo dan jurus pamungkas yang brutal.", accent: "#3B4BDB" },
  { id: "gm-20", slug: "mk-11-ultimate", title: "Mortal Kombat 11 Ultimate", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Fighting"], players_min: 1, players_max: 2, duration_min: 20, released_at: "2019", local_coop: true, age_rating: "18+", cover_url: "/covers/mk-11-ultimate.webp", blurb: "Paket lengkap MK11 dengan karakter tambahan dan mode cerita.", accent: "#F59E0B" },
  { id: "gm-21", slug: "tekken-7", title: "Tekken 7", platform: "PS4", platforms: ["PS4"], genre: ["Fighting"], players_min: 1, players_max: 2, duration_min: 20, released_at: "2017", local_coop: true, age_rating: "12+", cover_url: "/covers/tekken-7.webp", blurb: "Seri Tekken klasik yang sudah akrab bagi banyak pemain.", accent: "#E11D48" },

  // 19.4 Co-op dan Game Pesta, Satu Layar (16 judul)
  { id: "gm-22", slug: "split-fiction", title: "Split Fiction", platform: "PS5", platforms: ["PS5"], genre: ["Co-op", "Petualangan"], players_min: 2, players_max: 2, duration_min: 90, released_at: "2025", local_coop: true, age_rating: "12+", cover_url: "/covers/split-fiction.webp", blurb: "Co-op dua pemain dari kreator It Takes Two, berlatar dunia fiksi ilmiah dan fantasi.", accent: "#28B5F4" },
  { id: "gm-23", slug: "it-takes-two", title: "It Takes Two", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Co-op", "Petualangan"], players_min: 2, players_max: 2, duration_min: 90, released_at: "2021", local_coop: true, age_rating: "12+", cover_url: "/covers/it-takes-two.webp", blurb: "Petualangan kooperatif yang menuntut kekompakan dua pemain.", accent: "#0A84FF" },
  { id: "gm-24", slug: "a-way-out", title: "A Way Out", platform: "PS4", platforms: ["PS4"], genre: ["Co-op", "Aksi"], players_min: 2, players_max: 2, duration_min: 90, released_at: "2018", local_coop: true, age_rating: "18+", cover_url: "/covers/a-way-out.webp", blurb: "Kisah pelarian dari penjara yang dimainkan berdua dalam layar terbagi.", accent: "#EA580C" },
  { id: "gm-25", slug: "overcooked-2", title: "Overcooked! All You Can Eat", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Pesta", "Co-op"], players_min: 1, players_max: 4, duration_min: 40, released_at: "2020", local_coop: true, age_rating: "3+", cover_url: "/covers/overcooked-2.webp", blurb: "Memasak di dapur yang kacau; paling seru dimainkan satu meja.", accent: "#FF8FB8" },
  { id: "gm-26", slug: "sackboy", title: "Sackboy: A Big Adventure", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Platformer", "Co-op"], players_min: 1, players_max: 4, duration_min: 45, released_at: "2020", local_coop: true, age_rating: "7+", cover_url: "/covers/sackboy.webp", blurb: "Platformer berwarna cerah yang ramah untuk pemain segala usia.", accent: "#38BDF8" },
  { id: "gm-27", slug: "minecraft", title: "Minecraft", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Sandbox", "Kreatif"], players_min: 1, players_max: 4, duration_min: 60, released_at: "Rutin diperbarui", local_coop: true, age_rating: "7+", cover_url: "/covers/minecraft.webp", blurb: "Membangun dan menjelajah bersama dalam layar terbagi hingga empat pemain.", accent: "#22C55E" },
  { id: "gm-28", slug: "rayman-legends", title: "Rayman Legends", platform: "PS4", platforms: ["PS4"], genre: ["Platformer"], players_min: 1, players_max: 4, duration_min: 40, released_at: "2014", local_coop: true, age_rating: "7+", cover_url: "/covers/rayman-legends.webp", blurb: "Platformer musikal dengan level yang cepat, lucu, dan mudah dipelajari.", accent: "#FACC15" },
  { id: "gm-29", slug: "cuphead", title: "Cuphead", platform: "PS4", platforms: ["PS4"], genre: ["Aksi", "Co-op"], players_min: 1, players_max: 2, duration_min: 40, released_at: "2017", local_coop: true, age_rating: "10+", cover_url: "/covers/cuphead.webp", blurb: "Pertarungan bos bergaya animasi klasik tahun 1930-an yang menantang.", accent: "#F59E0B" },
  { id: "gm-30", slug: "human-fall-flat", title: "Human: Fall Flat", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Puzzle", "Co-op"], players_min: 1, players_max: 2, duration_min: 45, released_at: "2016", local_coop: true, age_rating: "7+", cover_url: "/covers/human-fall-flat.webp", blurb: "Teka-teki fisika dengan kontrol yang kocak dan penuh tawa.", accent: "#60A5FA" },
  { id: "gm-31", slug: "party-animals", title: "Party Animals", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Pesta"], players_min: 1, players_max: 4, duration_min: 30, released_at: "2023", local_coop: true, age_rating: "7+", cover_url: "/covers/party-animals.webp", blurb: "Perkelahian hewan menggemaskan dengan fisika yang kocak.", accent: "#FF8FB8" },
  { id: "gm-32", slug: "gang-beasts", title: "Gang Beasts", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Pesta"], players_min: 1, players_max: 4, duration_min: 30, released_at: "2017", local_coop: true, age_rating: "7+", cover_url: "/covers/gang-beasts.webp", blurb: "Perkelahian karakter lentur yang sulit dikendalikan dan mengundang tawa.", accent: "#F43F5E" },
  { id: "gm-33", slug: "rocket-league", title: "Rocket League", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Olahraga", "Balap"], players_min: 1, players_max: 4, duration_min: 25, released_at: "2015", local_coop: true, age_rating: "3+", cover_url: "/covers/rocket-league.webp", blurb: "Sepak bola dengan mobil, tersedia mode layar terbagi dan online.", accent: "#3B82F6" },
  { id: "gm-34", slug: "brawlhalla", title: "Brawlhalla", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Fighting", "Pesta"], players_min: 1, players_max: 4, duration_min: 20, released_at: "2017", local_coop: true, age_rating: "7+", cover_url: "/covers/brawlhalla.webp", blurb: "Platform fighter gratis dengan banyak karakter dan pertandingan cepat.", accent: "#06B6D4" },
  { id: "gm-35", slug: "crash-team-racing", title: "Crash Team Racing Nitro-Fueled", platform: "PS4", platforms: ["PS4"], genre: ["Balap Kart"], players_min: 1, players_max: 4, duration_min: 30, released_at: "2019", local_coop: true, age_rating: "3+", cover_url: "/covers/crash-team-racing.webp", blurb: "Balap kart bersama Crash Bandicoot dengan layar terbagi empat.", accent: "#EA580C" },
  { id: "gm-36", slug: "lego-star-wars", title: "LEGO Star Wars: The Skywalker Saga", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Aksi", "Petualangan"], players_min: 1, players_max: 2, duration_min: 60, released_at: "2022", local_coop: true, age_rating: "7+", cover_url: "/covers/lego-star-wars.webp", blurb: "Menjelajahi sembilan film utama Star Wars dalam gaya LEGO dengan co-op.", accent: "#FACC15" },
  { id: "gm-37", slug: "stardew-valley", title: "Stardew Valley", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Simulasi", "Co-op"], players_min: 1, players_max: 4, duration_min: 60, released_at: "2016", local_coop: true, age_rating: "7+", cover_url: "/covers/stardew-valley.webp", blurb: "Mengelola ladang dan kehidupan desa bersama hingga empat pemain.", accent: "#10B981" },

  // 19.5 Petualangan Solo (13 judul)
  { id: "gm-38", slug: "astro-bot", title: "Astro Bot", platform: "PS5", platforms: ["PS5"], genre: ["Platformer"], players_min: 1, players_max: 1, duration_min: 45, released_at: "2024", age_rating: "7+", cover_url: "/covers/astro-bot.webp", blurb: "Platformer penuh kejutan yang memanfaatkan DualSense, dinobatkan Game of the Year 2024.", accent: "#38BDF8" },
  { id: "gm-39", slug: "spider-man-2", title: "Marvel's Spider-Man 2", platform: "PS5", platforms: ["PS5"], genre: ["Aksi", "Petualangan"], players_min: 1, players_max: 1, duration_min: 60, released_at: "2023", age_rating: "12+", cover_url: "/covers/spider-man-2.webp", blurb: "Ayunan jaring bersama Peter Parker dan Miles Morales di New York.", accent: "#FF453A" },
  { id: "gm-40", slug: "god-of-war-ragnarok", title: "God of War Ragnarök", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Aksi", "Petualangan"], players_min: 1, players_max: 1, duration_min: 60, released_at: "2022", age_rating: "18+", cover_url: "/covers/god-of-war-ragnarok.webp", blurb: "Perjalanan Kratos dan Atreus di dunia mitologi Nordik.", accent: "#0EA5E9" },
  { id: "gm-41", slug: "ghost-of-yotei", title: "Ghost of Yōtei", platform: "PS5", platforms: ["PS5"], genre: ["Aksi", "Dunia Terbuka"], players_min: 1, players_max: 1, duration_min: 60, released_at: "Okt 2025", age_rating: "18+", cover_url: "/covers/ghost-of-yotei.webp", blurb: "Petualangan samurai di Jepang abad ke-17 dengan pertarungan pedang yang intens.", accent: "#E11D48" },
  { id: "gm-42", slug: "ghost-of-tsushima", title: "Ghost of Tsushima Director's Cut", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Aksi", "Dunia Terbuka"], players_min: 1, players_max: 1, duration_min: 60, released_at: "2021", age_rating: "18+", cover_url: "/covers/ghost-of-tsushima.webp", blurb: "Samurai di Pulau Tsushima saat invasi Mongol.", accent: "#DC2626" },
  { id: "gm-43", slug: "elden-ring-nightreign", title: "Elden Ring Nightreign", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Aksi", "RPG"], players_min: 1, players_max: 1, duration_min: 50, released_at: "2025", age_rating: "16+", cover_url: "/covers/elden-ring-nightreign.webp", blurb: "Versi bertahan hidup di dunia Elden Ring; co-op online hingga tiga pemain.", accent: "#30D158" },
  { id: "gm-44", slug: "black-myth-wukong", title: "Black Myth: Wukong", platform: "PS5", platforms: ["PS5"], genre: ["Aksi", "RPG"], players_min: 1, players_max: 1, duration_min: 60, released_at: "2024", age_rating: "16+", cover_url: "/covers/black-myth-wukong.webp", blurb: "Aksi RPG mitologi Tiongkok dengan pertarungan bos yang menantang.", accent: "#FFD60A" },
  { id: "gm-45", slug: "monster-hunter-wilds", title: "Monster Hunter Wilds", platform: "PS5", platforms: ["PS5"], genre: ["Aksi", "RPG"], players_min: 1, players_max: 1, duration_min: 60, released_at: "2025", age_rating: "12+", cover_url: "/covers/monster-hunter-wilds.webp", blurb: "Berburu monster raksasa; co-op online hingga empat pemain.", accent: "#26C485" },
  { id: "gm-46", slug: "red-dead-redemption-2", title: "Red Dead Redemption 2", platform: "PS4", platforms: ["PS4"], genre: ["Aksi", "Dunia Terbuka"], players_min: 1, players_max: 1, duration_min: 60, released_at: "2018", age_rating: "18+", cover_url: "/covers/red-dead-redemption-2.webp", blurb: "Kisah koboi dengan dunia terbuka yang sangat detail.", accent: "#DC2626" },
  { id: "gm-47", slug: "gta-v", title: "Grand Theft Auto V", platform: "PS4", platforms: ["PS4", "PS5"], genre: ["Aksi", "Dunia Terbuka"], players_min: 1, players_max: 1, duration_min: 60, released_at: "2013", age_rating: "18+", cover_url: "/covers/gta-v.webp", blurb: "Berkeliling Los Santos; edisi Enhanced tersedia khusus PS5.", accent: "#1D1A2F" },
  { id: "gm-48", slug: "the-last-of-us-part-i", title: "The Last of Us Part I", platform: "PS5", platforms: ["PS5"], genre: ["Aksi", "Bertahan Hidup"], players_min: 1, players_max: 1, duration_min: 60, released_at: "2022", age_rating: "18+", cover_url: "/covers/the-last-of-us-part-i.webp", blurb: "Perjalanan Joel dan Ellie dengan visual yang diperbarui untuk PS5.", accent: "#16A34A" },
  { id: "gm-49", slug: "clair-obscur-expedition-33", title: "Clair Obscur: Expedition 33", platform: "PS5", platforms: ["PS5"], genre: ["RPG"], players_min: 1, players_max: 1, duration_min: 60, released_at: "2025", age_rating: "16+", cover_url: "/covers/clair-obscur-expedition-33.webp", blurb: "RPG berbasis giliran dengan nuansa visual Belle Époque yang khas.", accent: "#A855F7" },
  { id: "gm-50", slug: "battlefield-6", title: "Battlefield 6", platform: "PS5", platforms: ["PS5"], genre: ["FPS"], players_min: 1, players_max: 1, duration_min: 45, released_at: "Okt 2025", age_rating: "18+", cover_url: "/covers/battlefield-6.webp", blurb: "Penembak perang skala besar; mode multiplayer berjalan online.", accent: "#0284C7" },

  // 19.6 Board Game (16 judul)
  { id: "gm-51", slug: "catan", title: "Catan", platform: "BOARD", platforms: ["BOARD"], genre: ["Strategi", "Dagang"], players_min: 3, players_max: 4, duration_min: 75, age_rating: "10+", cover_url: "/covers/catan.webp", blurb: "Bangun jalan dan permukiman, lalu tukar sumber daya sebelum pulau penuh.", accent: "#FF5A3C" },
  { id: "gm-52", slug: "uno", title: "UNO", platform: "BOARD", platforms: ["BOARD"], genre: ["Kartu", "Pesta"], players_min: 2, players_max: 10, duration_min: 25, age_rating: "7+", cover_url: "/covers/uno-stacko.webp", blurb: "Permainan kartu cepat yang mudah dipelajari dan penuh kejutan.", accent: "#FFC93C" },
  { id: "gm-53", slug: "monopoly", title: "Monopoly", platform: "BOARD", platforms: ["BOARD"], genre: ["Strategi", "Keluarga"], players_min: 2, players_max: 8, duration_min: 120, age_rating: "8+", cover_url: "/covers/monopoly.webp", blurb: "Kumpulkan properti dan tagih sewa hingga lawan kehabisan uang.", accent: "#19B5A5" },
  { id: "gm-54", slug: "codenames", title: "Codenames", platform: "BOARD", platforms: ["BOARD"], genre: ["Kata", "Tim"], players_min: 4, players_max: 8, duration_min: 20, age_rating: "10+", cover_url: "/covers/codenames.webp", blurb: "Dua tim menebak kata rahasia lewat satu petunjuk singkat.", accent: "#3B4BDB" },
  { id: "gm-55", slug: "exploding-kittens", title: "Exploding Kittens", platform: "BOARD", platforms: ["BOARD"], genre: ["Kartu", "Pesta"], players_min: 2, players_max: 5, duration_min: 15, age_rating: "7+", cover_url: "/covers/exploding-kittens.webp", blurb: "Tarik kartu dan hindari kucing meledak dengan kartu penjinak.", accent: "#FF8FB8" },
  { id: "gm-56", slug: "splendor", title: "Splendor", platform: "BOARD", platforms: ["BOARD"], genre: ["Strategi"], players_min: 2, players_max: 4, duration_min: 30, age_rating: "10+", cover_url: "/covers/splendor.webp", blurb: "Kumpulkan permata dan bangun jaringan pedagang.", accent: "#3B4BDB" },
  { id: "gm-57", slug: "jenga", title: "Jenga", platform: "BOARD", platforms: ["BOARD"], genre: ["Keterampilan"], players_min: 2, players_max: 8, duration_min: 15, age_rating: "6+", cover_url: "/covers/jenga.webp", blurb: "Tarik balok satu per satu tanpa meruntuhkan menara.", accent: "#D97706" },
  { id: "gm-58", slug: "ultimate-werewolf", title: "Ultimate Werewolf", platform: "BOARD", platforms: ["BOARD"], genre: ["Deduksi Sosial"], players_min: 5, players_max: 15, duration_min: 35, age_rating: "12+", cover_url: "/covers/ultimate-werewolf.webp", blurb: "Warga desa mencari serigala yang menyamar di antara mereka.", accent: "#7C3AED" },
  { id: "gm-59", slug: "ticket-to-ride", title: "Ticket to Ride", platform: "BOARD", platforms: ["BOARD"], genre: ["Strategi", "Keluarga"], players_min: 2, players_max: 5, duration_min: 50, age_rating: "8+", cover_url: "/covers/ticket-to-ride.webp", blurb: "Bangun jalur kereta antar kota untuk menyelesaikan rute.", accent: "#2563EB" },
  { id: "gm-60", slug: "carcassonne", title: "Carcassonne", platform: "BOARD", platforms: ["BOARD"], genre: ["Strategi", "Ubin"], players_min: 2, players_max: 5, duration_min: 35, age_rating: "7+", cover_url: "/covers/carcassonne.webp", blurb: "Susun ubin untuk membangun kota, jalan, dan ladang.", accent: "#0EA5E9" },
  { id: "gm-61", slug: "dixit", title: "Dixit", platform: "BOARD", platforms: ["BOARD"], genre: ["Bercerita", "Kreatif"], players_min: 3, players_max: 6, duration_min: 30, age_rating: "8+", cover_url: "/covers/dixit.webp", blurb: "Tebak kartu bergambar lewat petunjuk yang imajinatif.", accent: "#9333EA" },
  { id: "gm-62", slug: "pandemic", title: "Pandemic", platform: "BOARD", platforms: ["BOARD"], genre: ["Kooperatif"], players_min: 2, players_max: 4, duration_min: 50, age_rating: "8+", cover_url: "/covers/pandemic.webp", blurb: "Bekerja sama menghentikan penyebaran wabah di seluruh dunia.", accent: "#0D9488" },
  { id: "gm-63", slug: "cluedo", title: "Cluedo", platform: "BOARD", platforms: ["BOARD"], genre: ["Deduksi"], players_min: 3, players_max: 6, duration_min: 45, age_rating: "8+", cover_url: "/covers/cluedo.webp", blurb: "Ungkap pelaku, senjata, dan lokasi kejadian lewat penyelidikan.", accent: "#B91C1C" },
  { id: "gm-64", slug: "taboo", title: "Taboo", platform: "BOARD", platforms: ["BOARD"], genre: ["Kata", "Tim"], players_min: 4, players_max: 10, duration_min: 30, age_rating: "12+", cover_url: "/covers/taboo.webp", blurb: "Jelaskan kata tanpa menyebut kata terlarang di kartu.", accent: "#EC4899" },
  { id: "gm-65", slug: "azul", title: "Azul", platform: "BOARD", platforms: ["BOARD"], genre: ["Abstrak", "Keluarga"], players_min: 2, players_max: 4, duration_min: 35, age_rating: "8+", cover_url: "/covers/azul.webp", blurb: "Susun ubin berwarna menjadi pola yang bernilai tinggi.", accent: "#0EA5E9" },
  { id: "gm-66", slug: "kingdomino", title: "Kingdomino", platform: "BOARD", platforms: ["BOARD"], genre: ["Keluarga", "Ubin"], players_min: 2, players_max: 4, duration_min: 18, age_rating: "8+", cover_url: "/covers/kingdomino.webp", blurb: "Susun kerajaan dari ubin domino dalam permainan singkat.", accent: "#16A34A" },
];

export const SEED_GAMES: Game[] = RAW_SEED_GAMES.map((game) => {
  const gen = GENERATED_COVERS[game.slug];
  if (!gen) return game;
  return {
    ...game,
    cover_url: gen.cover_url,
    blur: gen.blur,
    cover_mode: gen.cover_mode,
  };
});

export const STATION_GAME_MAP: Record<string, string[]> = {
  // Lantai 1 Reguler PS4 (10 units — minimal 8 game PS4 per unit, bervariasi)
  "st-1": ["gm-9", "gm-10", "gm-15", "gm-18", "gm-23", "gm-25", "gm-27", "gm-31", "gm-47"],
  "st-2": ["gm-9", "gm-10", "gm-20", "gm-21", "gm-24", "gm-26", "gm-33", "gm-35", "gm-46"],
  "st-3": ["gm-9", "gm-10", "gm-18", "gm-23", "gm-25", "gm-28", "gm-29", "gm-32", "gm-40"],
  "st-4": ["gm-9", "gm-10", "gm-15", "gm-20", "gm-27", "gm-30", "gm-34", "gm-36", "gm-42"],
  "st-5": ["gm-10", "gm-18", "gm-21", "gm-23", "gm-24", "gm-25", "gm-31", "gm-37", "gm-47"],
  "st-6": ["gm-9", "gm-10", "gm-15", "gm-26", "gm-27", "gm-29", "gm-33", "gm-35", "gm-43"],
  "st-7": ["gm-9", "gm-10", "gm-18", "gm-20", "gm-25", "gm-28", "gm-32", "gm-34", "gm-46"],
  "st-8": ["gm-9", "gm-10", "gm-21", "gm-23", "gm-27", "gm-30", "gm-31", "gm-36", "gm-40"],
  "st-9": ["gm-10", "gm-15", "gm-18", "gm-24", "gm-25", "gm-26", "gm-33", "gm-37", "gm-42"],
  "st-10": ["gm-9", "gm-10", "gm-20", "gm-21", "gm-23", "gm-29", "gm-32", "gm-35", "gm-47"],

  // Lantai 1 Board Game (6 meja — 16 judul terdistribusi)
  "st-11": ["gm-51", "gm-52", "gm-53", "gm-55", "gm-56", "gm-57", "gm-65"],
  "st-12": ["gm-51", "gm-52", "gm-54", "gm-58", "gm-59", "gm-62", "gm-64"],
  "st-13": ["gm-52", "gm-54", "gm-55", "gm-57", "gm-60", "gm-61", "gm-66"],
  "st-14": ["gm-51", "gm-52", "gm-53", "gm-56", "gm-59", "gm-63", "gm-65"],
  "st-19": ["gm-52", "gm-54", "gm-57", "gm-58", "gm-61", "gm-64", "gm-66"],
  "st-20": ["gm-52", "gm-53", "gm-55", "gm-56", "gm-60", "gm-62", "gm-63"],

  // Lantai 2 VIP Rooms — PS5 Exclusive (Grand Theft Auto VI hanya di VIP A & VIP B)
  "st-15": ["gm-1", "gm-2", "gm-3", "gm-4", "gm-9", "gm-11", "gm-14", "gm-17", "gm-22", "gm-38", "gm-41", "gm-44"],
  "st-16": ["gm-1", "gm-5", "gm-6", "gm-7", "gm-8", "gm-9", "gm-12", "gm-16", "gm-19", "gm-39", "gm-45", "gm-50"],
  "st-17": ["gm-9", "gm-11", "gm-22", "gm-23", "gm-25", "gm-26", "gm-31", "gm-36", "gm-43", "gm-49"],
  "st-18": ["gm-9", "gm-11", "gm-12", "gm-13", "gm-14", "gm-15", "gm-16", "gm-17", "gm-18", "gm-48"],
};

export function buildInitialSessions(nowMs: number): StationSession[] {
  return [
    {
      id: "ses-1",
      station_id: "st-1",
      started_at: new Date(nowMs - 45 * 60000).toISOString(),
      ends_at: new Date(nowMs + 8 * 60000).toISOString(),
    },
    {
      id: "ses-2",
      station_id: "st-3",
      started_at: new Date(nowMs - 20 * 60000).toISOString(),
      ends_at: new Date(nowMs + 42 * 60000).toISOString(),
    },
    {
      id: "ses-3",
      station_id: "st-7",
      started_at: new Date(nowMs - 52 * 60000).toISOString(),
      ends_at: new Date(nowMs + 6 * 60000).toISOString(),
    },
    {
      id: "ses-4",
      station_id: "st-15",
      started_at: new Date(nowMs - 30 * 60000).toISOString(),
      ends_at: new Date(nowMs + 85 * 60000).toISOString(),
    },
    {
      id: "ses-5",
      station_id: "st-11",
      started_at: new Date(nowMs - 40 * 60000).toISOString(),
      ends_at: new Date(nowMs + 35 * 60000).toISOString(),
    },
  ];
}

export function buildInitialBookings(nowMs: number): StationBookingSlot[] {
  const nextHour = new Date(nowMs + 60 * 60000);
  const twoHoursLater = new Date(nowMs + 180 * 60000);
  return [
    {
      id: "bk-demo-1",
      code: "KOSI88",
      station_id: "st-16",
      game_id: "gm-3",
      start_at: nextHour.toISOString(),
      end_at: twoHoursLater.toISOString(),
      party_size: 4,
      status: "confirmed",
    },
  ];
}

export function buildInitialLobbies(nowMs: number): Lobby[] {
  return [
    {
      id: "lob-demo",
      code: "MABAR4",
      host_id: "usr-raka",
      game_id: "gm-9",
      wanted_start: new Date(nowMs + 30 * 60000).toISOString(),
      duration_h: 2,
      quorum: 4,
      status: "open",
      expires_at: new Date(nowMs + 120 * 60000).toISOString(),
      members: [
        {
          user_id: "usr-raka",
          nickname: "Raka",
          avatar: "kosi-1",
          is_ready: true,
          joined_at: new Date(nowMs - 10 * 60000).toISOString(),
        },
        {
          user_id: "usr-dimas",
          nickname: "Dimas",
          avatar: "kosi-3",
          is_ready: true,
          joined_at: new Date(nowMs - 6 * 60000).toISOString(),
        },
        {
          user_id: "usr-tiara",
          nickname: "Tiara",
          avatar: "kosi-5",
          is_ready: false,
          joined_at: new Date(nowMs - 2 * 60000).toISOString(),
        },
      ],
    },
  ];
}

export const INITIAL_QUEUE: QueueEntry[] = [
  {
    id: "q-1",
    nickname: "Fajar",
    station_type: "reguler",
    game_id: "gm-10",
    party_size: 2,
    status: "waiting",
    created_at: new Date(Date.now() - 12 * 60000).toISOString(),
  },
];

export const KOSI_AVATARS = [
  { id: "kosi-1", name: "Kosi Ori", bg: "#FF8FB8", eye: "#1D1A2F" },
  { id: "kosi-2", name: "Kosi Tosca", bg: "#19B5A5", eye: "#1D1A2F" },
  { id: "kosi-3", name: "Kosi Kuning", bg: "#FFC93C", eye: "#1D1A2F" },
  { id: "kosi-4", name: "Kosi Tomat", bg: "#FF5A3C", eye: "#FFF4DC" },
  { id: "kosi-5", name: "Kosi Biru", bg: "#3B4BDB", eye: "#FFF4DC" },
  { id: "kosi-6", name: "Kosi Malam", bg: "#241F45", eye: "#FFC93C" },
  { id: "kosi-7", name: "Kosi Krem", bg: "#FFF4DC", eye: "#1D1A2F" },
  { id: "kosi-8", name: "Kosi Mint", bg: "#98F5E1", eye: "#1D1A2F" },
];
