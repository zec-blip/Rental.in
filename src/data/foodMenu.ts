export type FoodCategory = "Makanan" | "Minuman" | "Paket";
export type ShopGroup = "all" | "kantin" | "mie" | "kopi" | "pedas" | "cemilan";

export interface FoodShop {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  group: Exclude<ShopGroup, "all">;
  distance: string;
  eta: string;
  tag?: string;
  isOfficial?: boolean;
  imageUrl: string;
}

export interface FoodItem {
  id: string;
  shopId: string;
  name: string;
  category: FoodCategory;
  price: number;
  description: string;
  badge?: string;
  imageUrl: string;
}

export const SHOP_GROUPS: { key: ShopGroup; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "kantin", label: "Kantin" },
  { key: "mie", label: "Mie & Nasi" },
  { key: "kopi", label: "Kopi" },
  { key: "pedas", label: "Pedas" },
  { key: "cemilan", label: "Cemilan" },
];

export const FOOD_SHOPS: FoodShop[] = [
  {
    id: "official-rentalin",
    name: "Official Rental.in",
    shortName: "Official Rental.in",
    subtitle: "Kantin resmi studio · Snack, minuman & paket mabar langsung ke meja",
    group: "kantin",
    distance: "0 m · Di Studio",
    eta: "3–5 mnt",
    tag: "Resmi",
    isOfficial: true,
    imageUrl: "/food/shops/official-rentalin.webp",
  },
  {
    id: "warung-bu-is",
    name: "Warung Bu Is",
    shortName: "Warung Bu Is",
    subtitle: "Mie goreng, nasi goreng, dan masakan rumahan hangat",
    group: "mie",
    distance: "85 m",
    eta: "8–12 mnt",
    tag: "Populer",
    imageUrl: "/food/shops/warung-bu-is.webp",
  },
  {
    id: "kopi-senopati",
    name: "Kopi Senopati",
    shortName: "Kopi Senopati",
    subtitle: "Es kopi susu gula aren, matcha, dan minuman dingin",
    group: "kopi",
    distance: "140 m",
    eta: "10 mnt",
    imageUrl: "/food/shops/kopi-senopati.webp",
  },
  {
    id: "geprek-mas-adit",
    name: "Ayam Geprek Mas Adit",
    shortName: "Geprek Mas Adit",
    subtitle: "Ayam geprek sambal bawang, katsu & es teh jumbo",
    group: "pedas",
    distance: "210 m",
    eta: "12–15 mnt",
    tag: "Kenyang",
    imageUrl: "/food/shops/geprek-mas-adit.webp",
  },
  {
    id: "martabak-toast-48",
    name: "Martabak & Toast 48",
    shortName: "Toast 48",
    subtitle: "Roti bakar mentega, martabak mini, dan cemilan manis",
    group: "cemilan",
    distance: "260 m",
    eta: "15 mnt",
    imageUrl: "/food/shops/martabak-toast-48.webp",
  },
  {
    id: "bakmi-ko-ahong",
    name: "Bakmi & Dimsum Ko Ahong",
    shortName: "Bakmi Ko Ahong",
    subtitle: "Bakmi ayam gurih, siomay kukus, dan pangsit rebus",
    group: "mie",
    distance: "320 m",
    eta: "15–18 mnt",
    imageUrl: "/food/shops/bakmi-ko-ahong.webp",
  },
];

export const FOOD_MENU: FoodItem[] = [
  {
    id: "fd-kentang-crispy",
    shopId: "official-rentalin",
    name: "Kentang Goreng + Saus Keju",
    category: "Makanan",
    price: 14000,
    description: "Renyah, aman dimakan sambil pegang stik.",
    badge: "Favorit",
    imageUrl: "/food/menu/fd-kentang-crispy.webp",
  },
  {
    id: "fd-paket-duel",
    shopId: "official-rentalin",
    name: "Paket Duel (2 Kentang + 2 Es Teh)",
    category: "Paket",
    price: 36000,
    description: "Hemat berdua buat yang lagi adu mekanik.",
    badge: "Hemat",
    imageUrl: "/food/menu/fd-paket-duel.webp",
  },
  {
    id: "fd-paket-squad",
    shopId: "official-rentalin",
    name: "Paket Squad (Mix Platter + 4 Es Teh)",
    category: "Paket",
    price: 62000,
    description: "Sosis, nugget, kentang goreng + 4 es teh jumbo.",
    badge: "Ramean",
    imageUrl: "/food/menu/fd-paket-squad.webp",
  },
  {
    id: "fd-air-mineral",
    shopId: "official-rentalin",
    name: "Air Mineral Dingin 600ml",
    category: "Minuman",
    price: 5000,
    description: "Botol dingin langsung dari kulkas.",
    imageUrl: "/food/menu/fd-air-mineral.webp",
  },
  {
    id: "fd-indomie-telor",
    shopId: "warung-bu-is",
    name: "Indomie Goreng Telor + Kornet",
    category: "Makanan",
    price: 15000,
    description: "Porsi pas buat ganjal perut di tengah match.",
    badge: "Favorit",
    imageUrl: "/food/menu/fd-indomie-telor.webp",
  },
  {
    id: "fd-nasgor-bu-is",
    shopId: "warung-bu-is",
    name: "Nasi Goreng Kampung Bu Is",
    category: "Makanan",
    price: 18000,
    description: "Nasi goreng bumbu ulek + telur mata sapi & kerupuk.",
    imageUrl: "/food/menu/fd-nasgor-bu-is.webp",
  },
  {
    id: "fd-es-teh-jumbo",
    shopId: "warung-bu-is",
    name: "Es Teh Manis Jumbo",
    category: "Minuman",
    price: 7000,
    description: "Segar ukuran besar buat nemenin sesi panjang.",
    imageUrl: "/food/menu/fd-es-teh-jumbo.webp",
  },
  {
    id: "fd-kopi-kosi",
    shopId: "kopi-senopati",
    name: "Es Kopi Susu Gula Aren",
    category: "Minuman",
    price: 14000,
    description: "Kopi susu dingin biar fokus push rank.",
    badge: "Best Seller",
    imageUrl: "/food/menu/fd-kopi-kosi.webp",
  },
  {
    id: "fd-matcha-latte",
    shopId: "kopi-senopati",
    name: "Iced Matcha Latte",
    category: "Minuman",
    price: 16000,
    description: "Matcha creamy dingin tanpa bikin deg-degan.",
    imageUrl: "/food/menu/fd-matcha-latte.webp",
  },
  {
    id: "fd-geprek-original",
    shopId: "geprek-mas-adit",
    name: "Paket Geprek + Nasi + Es Teh",
    category: "Paket",
    price: 21000,
    description: "Ayam krispi sambal bawang level 1–5 + nasi hangat.",
    badge: "Kenyang",
    imageUrl: "/food/menu/fd-geprek-original.webp",
  },
  {
    id: "fd-ricebowl-katsu",
    shopId: "geprek-mas-adit",
    name: "Rice Bowl Chicken Katsu",
    category: "Makanan",
    price: 22000,
    description: "Nasi hangat, ayam katsu renyah, saus teriyaki.",
    imageUrl: "/food/menu/fd-ricebowl-katsu.webp",
  },
  {
    id: "fd-roti-bakar",
    shopId: "martabak-toast-48",
    name: "Roti Bakar Coklat Keju",
    category: "Makanan",
    price: 16000,
    description: "Roti tebal panggang mentega dengan isian melimpah.",
    badge: "Favorit",
    imageUrl: "/food/menu/fd-roti-bakar.webp",
  },
  {
    id: "fd-martabak-mini",
    shopId: "martabak-toast-48",
    name: "Martabak Mini Keju Kacang",
    category: "Makanan",
    price: 15000,
    description: "Cemilan manis hangat tanpa bikin tangan berminyak.",
    imageUrl: "/food/menu/fd-martabak-mini.webp",
  },
  {
    id: "fd-bakmi-ayam",
    shopId: "bakmi-ko-ahong",
    name: "Bakmi Ayam Pangsit Rebus",
    category: "Makanan",
    price: 20000,
    description: "Mie kenyal dengan topping ayam cincang & kuah kaldu.",
    badge: "Favorit",
    imageUrl: "/food/menu/fd-bakmi-ayam.webp",
  },
  {
    id: "fd-dimsum-mix",
    shopId: "bakmi-ko-ahong",
    name: "Dimsum Siomay Kukus (4 pcs)",
    category: "Makanan",
    price: 18000,
    description: "Siomay ayam udang hangat dengan saus chili oil.",
    imageUrl: "/food/menu/fd-dimsum-mix.webp",
  },
];
