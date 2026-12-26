export type FoodCategory = "Makanan" | "Minuman" | "Paket";

export interface FoodShop {
  id: string;
  name: string;
  type: string;
  distance: string;
  eta: string;
  isOfficial?: boolean;
  image480: string;
  image800: string;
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

export const FOOD_SHOPS: FoodShop[] = [
  {
    id: "official-rentalin",
    name: "Official Rental.in",
    type: "Kantin Resmi Studio · Snack & Minuman Mabar",
    distance: "0 m · Di Studio",
    eta: "3–5 mnt",
    isOfficial: true,
    image480: "/food/shops/official-rentalin-480.webp",
    image800: "/food/shops/official-rentalin-800.webp",
  },
  {
    id: "warung-bu-is",
    name: "Warung Bu Is",
    type: "Mie Goreng, Nasi Goreng & Masakan Rumahan",
    distance: "50 m",
    eta: "8–10 mnt",
    image480: "/food/shops/warung-bu-is-480.webp",
    image800: "/food/shops/warung-bu-is-800.webp",
  },
  {
    id: "dapur-mas-jo",
    name: "Dapur Mas Jo",
    type: "Bakmi Ayam, Dimsum & Kuah Hangat",
    distance: "180 m",
    eta: "10–14 mnt",
    image480: "/food/shops/dapur-mas-jo-480.webp",
    image800: "/food/shops/dapur-mas-jo-800.webp",
  },
  {
    id: "kedai-senja",
    name: "Kedai Senja",
    type: "Kopi Susu Gula Aren & Matcha Dingin",
    distance: "320 m",
    eta: "12–15 mnt",
    image480: "/food/shops/kedai-senja-480.webp",
    image800: "/food/shops/kedai-senja-800.webp",
  },
  {
    id: "ayam-geprek-bara",
    name: "Ayam Geprek Bara",
    type: "Ayam Geprek Pedas & Rice Bowl Katsu",
    distance: "520 m",
    eta: "15–18 mnt",
    image480: "/food/shops/ayam-geprek-bara-480.webp",
    image800: "/food/shops/ayam-geprek-bara-800.webp",
  },
  {
    id: "es-teh-pojok",
    name: "Es Teh Pojok",
    type: "Es Teh Jumbo, Teh Tarik & Minuman Segar",
    distance: "780 m",
    eta: "15–20 mnt",
    image480: "/food/shops/es-teh-pojok-480.webp",
    image800: "/food/shops/es-teh-pojok-800.webp",
  },
  {
    id: "roti-bakar-88",
    name: "Roti Bakar 88",
    type: "Roti Bakar Mentega & Martabak Mini",
    distance: "1,1 km",
    eta: "20–25 mnt",
    image480: "/food/shops/roti-bakar-88-480.webp",
    image800: "/food/shops/roti-bakar-88-800.webp",
  },
];

export const FOOD_MENU: FoodItem[] = [
  {
    id: "fd-kentang-crispy",
    shopId: "official-rentalin",
    name: "Kentang Goreng + Saus Keju",
    category: "Makanan",
    price: 14000,
    description: "Renyaah, aman dimakan sambil pegang stik.",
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
    id: "fd-bakmi-ayam",
    shopId: "dapur-mas-jo",
    name: "Bakmi Ayam Pangsit Rebus",
    category: "Makanan",
    price: 20000,
    description: "Mie kenyal dengan topping ayam cincang & kuah kaldu.",
    badge: "Favorit",
    imageUrl: "/food/menu/fd-bakmi-ayam.webp",
  },
  {
    id: "fd-dimsum-mix",
    shopId: "dapur-mas-jo",
    name: "Dimsum Siomay Kukus (4 pcs)",
    category: "Makanan",
    price: 18000,
    description: "Siomay ayam udang hangat dengan saus chili oil.",
    imageUrl: "/food/menu/fd-dimsum-mix.webp",
  },
  {
    id: "fd-kopi-kosi",
    shopId: "kedai-senja",
    name: "Es Kopi Susu Gula Aren",
    category: "Minuman",
    price: 14000,
    description: "Kopi susu dingin biar fokus push rank.",
    badge: "Best Seller",
    imageUrl: "/food/menu/fd-kopi-kosi.webp",
  },
  {
    id: "fd-matcha-latte",
    shopId: "kedai-senja",
    name: "Iced Matcha Latte",
    category: "Minuman",
    price: 16000,
    description: "Matcha creamy dingin tanpa bikin deg-degan.",
    imageUrl: "/food/menu/fd-matcha-latte.webp",
  },
  {
    id: "fd-geprek-original",
    shopId: "ayam-geprek-bara",
    name: "Paket Geprek + Nasi + Es Teh",
    category: "Paket",
    price: 21000,
    description: "Ayam krispi sambal bawang level 1–5 + nasi hangat.",
    badge: "Kenyang",
    imageUrl: "/food/menu/fd-geprek-original.webp",
  },
  {
    id: "fd-ricebowl-katsu",
    shopId: "ayam-geprek-bara",
    name: "Rice Bowl Chicken Katsu",
    category: "Makanan",
    price: 22000,
    description: "Nasi hangat, ayam katsu renyah, saus teriyaki.",
    imageUrl: "/food/menu/fd-ricebowl-katsu.webp",
  },
  {
    id: "fd-es-teh-jumbo",
    shopId: "es-teh-pojok",
    name: "Es Teh Manis Jumbo",
    category: "Minuman",
    price: 7000,
    description: "Segar ukuran besar buat nemenin sesi panjang.",
    badge: "Segar",
    imageUrl: "/food/menu/fd-es-teh-jumbo.webp",
  },
  {
    id: "fd-roti-bakar",
    shopId: "roti-bakar-88",
    name: "Roti Bakar Coklat Keju",
    category: "Makanan",
    price: 16000,
    description: "Roti tebal panggang mentega dengan isian melimpah.",
    badge: "Favorit",
    imageUrl: "/food/menu/fd-roti-bakar.webp",
  },
  {
    id: "fd-martabak-mini",
    shopId: "roti-bakar-88",
    name: "Martabak Mini Keju Kacang",
    category: "Makanan",
    price: 15000,
    description: "Cemilan manis hangat tanpa bikin tangan berminyak.",
    imageUrl: "/food/menu/fd-martabak-mini.webp",
  },
];
