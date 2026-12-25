export type FoodCategory = "Makanan" | "Minuman" | "Paket";

export interface FoodItem {
  id: string;
  name: string;
  category: FoodCategory;
  price: number;
  description: string;
  badge?: string;
}

export const FOOD_MENU: FoodItem[] = [
  {
    id: "fd-indomie-telor",
    name: "Indomie Goreng Telor + Kornet",
    category: "Makanan",
    price: 15000,
    description: "Porsi pas buat ganjal perut di tengah match.",
    badge: "Favorit",
  },
  {
    id: "fd-kentang-crispy",
    name: "Kentang Goreng + Saus Keju",
    category: "Makanan",
    price: 14000,
    description: "Renyaah, aman dimakan sambil pegang stik.",
  },
  {
    id: "fd-roti-bakar",
    name: "Roti Bakar Coklat Keju",
    category: "Makanan",
    price: 16000,
    description: "Roti tebal panggang mentega dengan isian melimpah.",
  },
  {
    id: "fd-ricebowl-katsu",
    name: "Rice Bowl Chicken Katsu",
    category: "Makanan",
    price: 22000,
    description: "Nasi hangat, ayam katsu renyah, saus teriyaki.",
    badge: "Kenyang",
  },
  {
    id: "fd-kopi-kosi",
    name: "Es Kopi Susu Kosi",
    category: "Minuman",
    price: 14000,
    description: "Kopi susu gula aren dingin biar fokus push rank.",
    badge: "Best Seller",
  },
  {
    id: "fd-es-teh-jumbo",
    name: "Es Teh Manis Jumbo",
    category: "Minuman",
    price: 7000,
    description: "Segar ukuran besar buat nemenin sesi panjang.",
  },
  {
    id: "fd-matcha-latte",
    name: "Iced Matcha Latte",
    category: "Minuman",
    price: 16000,
    description: "Matcha creamy dingin tanpa bikin deg-degan.",
  },
  {
    id: "fd-air-mineral",
    name: "Air Mineral Dingin 600ml",
    category: "Minuman",
    price: 5000,
    description: "Botol dingin langsung dari kulkas.",
  },
  {
    id: "fd-paket-duel",
    name: "Paket Duel (2 Kentang + 2 Es Teh)",
    category: "Paket",
    price: 36000,
    description: "Hemat berdua buat yang lagi adu mekanik.",
    badge: "Hemat",
  },
  {
    id: "fd-paket-squad",
    name: "Paket Squad (Mix Platter + 4 Es Teh)",
    category: "Paket",
    price: 62000,
    description: "Sosis, nugget, kentang goreng + 4 es teh jumbo.",
    badge: "Ramean",
  },
];

