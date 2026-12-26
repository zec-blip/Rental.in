export type FoodCategory = "Makanan" | "Minuman" | "Paket";

export interface FoodShop {
  id: string;
  name: string;
  subtitle: string;
  distance: string;
  eta: string;
  tag?: string;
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
}

export const FOOD_SHOPS: FoodShop[] = [
  {
    id: "official-rentalin",
    name: "Official Rental.in",
    subtitle: "Kantin resmi studio · Snack & minuman mabar siap antar ke meja",
    distance: "0 m · Di Studio",
    eta: "3–5 mnt",
    tag: "Resmi",
    imageUrl:
      "https://images.unsplash.com/photo-1561758033-d89a9ad46330?auto=format&fit=crop&w=700&q=75",
  },
  {
    id: "warung-bu-is",
    name: "Warung Bu Is",
    subtitle: "Mie goreng, nasi goreng, dan masakan rumahan hangat",
    distance: "85 m",
    eta: "8–12 mnt",
    tag: "Populer",
    imageUrl:
      "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=700&q=75",
  },
  {
    id: "kopi-senopati",
    name: "Kopi Senopati",
    subtitle: "Es kopi susu gula aren, matcha, dan minuman dingin",
    distance: "140 m",
    eta: "10 mnt",
    imageUrl:
      "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=700&q=75",
  },
  {
    id: "geprek-mas-adit",
    name: "Ayam Geprek Mas Adit",
    subtitle: "Ayam geprek sambal bawang, nasi hangat & es teh jumbo",
    distance: "210 m",
    eta: "12–15 mnt",
    tag: "Kenyang",
    imageUrl:
      "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=700&q=75",
  },
  {
    id: "martabak-toast-48",
    name: "Martabak & Toast 48",
    subtitle: "Roti bakar mentega, martabak mini, dan cemilan manis",
    distance: "260 m",
    eta: "15 mnt",
    imageUrl:
      "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=700&q=75",
  },
  {
    id: "bakmi-ko-ahong",
    name: "Bakmi & Dimsum Ko Ahong",
    subtitle: "Bakmi ayam gurih, siomay kukus, dan pangsit rebus",
    distance: "320 m",
    eta: "15–18 mnt",
    imageUrl:
      "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=700&q=75",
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
  },
  {
    id: "fd-paket-duel",
    shopId: "official-rentalin",
    name: "Paket Duel (2 Kentang + 2 Es Teh)",
    category: "Paket",
    price: 36000,
    description: "Hemat berdua buat yang lagi adu mekanik.",
    badge: "Hemat",
  },
  {
    id: "fd-paket-squad",
    shopId: "official-rentalin",
    name: "Paket Squad (Mix Platter + 4 Es Teh)",
    category: "Paket",
    price: 62000,
    description: "Sosis, nugget, kentang goreng + 4 es teh jumbo.",
    badge: "Ramean",
  },
  {
    id: "fd-air-mineral",
    shopId: "official-rentalin",
    name: "Air Mineral Dingin 600ml",
    category: "Minuman",
    price: 5000,
    description: "Botol dingin langsung dari kulkas.",
  },
  {
    id: "fd-indomie-telor",
    shopId: "warung-bu-is",
    name: "Indomie Goreng Telor + Kornet",
    category: "Makanan",
    price: 15000,
    description: "Porsi pas buat ganjal perut di tengah match.",
    badge: "Favorit",
  },
  {
    id: "fd-nasgor-bu-is",
    shopId: "warung-bu-is",
    name: "Nasi Goreng Kampung Bu Is",
    category: "Makanan",
    price: 18000,
    description: "Nasi goreng bumbu ulek + telur mata sapi & kerupuk.",
  },
  {
    id: "fd-es-teh-jumbo",
    shopId: "warung-bu-is",
    name: "Es Teh Manis Jumbo",
    category: "Minuman",
    price: 7000,
    description: "Segar ukuran besar buat nemenin sesi panjang.",
  },
  {
    id: "fd-kopi-kosi",
    shopId: "kopi-senopati",
    name: "Es Kopi Susu Gula Aren",
    category: "Minuman",
    price: 14000,
    description: "Kopi susu dingin biar fokus push rank.",
    badge: "Best Seller",
  },
  {
    id: "fd-matcha-latte",
    shopId: "kopi-senopati",
    name: "Iced Matcha Latte",
    category: "Minuman",
    price: 16000,
    description: "Matcha creamy dingin tanpa bikin deg-degan.",
  },
  {
    id: "fd-geprek-original",
    shopId: "geprek-mas-adit",
    name: "Paket Geprek + Nasi + Es Teh",
    category: "Paket",
    price: 21000,
    description: "Ayam krispi sambal bawang level 1–5 + nasi hangat.",
    badge: "Kenyang",
  },
  {
    id: "fd-ricebowl-katsu",
    shopId: "geprek-mas-adit",
    name: "Rice Bowl Chicken Katsu",
    category: "Makanan",
    price: 22000,
    description: "Nasi hangat, ayam katsu renyah, saus teriyaki.",
  },
  {
    id: "fd-roti-bakar",
    shopId: "martabak-toast-48",
    name: "Roti Bakar Coklat Keju",
    category: "Makanan",
    price: 16000,
    description: "Roti tebal panggang mentega dengan isian melimpah.",
    badge: "Favorit",
  },
  {
    id: "fd-martabak-mini",
    shopId: "martabak-toast-48",
    name: "Martabak Mini Keju Kacang",
    category: "Makanan",
    price: 15000,
    description: "Cemilan manis hangat tanpa bikin tangan berminyak.",
  },
  {
    id: "fd-bakmi-ayam",
    shopId: "bakmi-ko-ahong",
    name: "Bakmi Ayam Pangsit Rebus",
    category: "Makanan",
    price: 20000,
    description: "Mie kenyal dengan topping ayam cincang & kuah kaldu.",
    badge: "Favorit",
  },
  {
    id: "fd-dimsum-mix",
    shopId: "bakmi-ko-ahong",
    name: "Dimsum Siomay Kukus (4 pcs)",
    category: "Makanan",
    price: 18000,
    description: "Siomay ayam udang hangat dengan saus chili oil.",
  },
];
