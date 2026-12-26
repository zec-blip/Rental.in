"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  FOOD_MENU,
  FOOD_SHOPS,
  type FoodItem,
  type FoodShop,
} from "@/data/foodMenu";
import { formatRupiah } from "@/lib/domain/codes";
import { useVenue } from "@/lib/realtime/VenueProvider";

type MenuFilterKey =
  | "semua"
  | "mie"
  | "nasi"
  | "kentang"
  | "roti"
  | "es-teh"
  | "kopi"
  | "paket";

const VISUAL_CATEGORIES: { key: MenuFilterKey; label: string }[] = [
  { key: "semua", label: "Semua" },
  { key: "mie", label: "Mie" },
  { key: "nasi", label: "Nasi Goreng" },
  { key: "kentang", label: "Kentang" },
  { key: "roti", label: "Roti Bakar" },
  { key: "es-teh", label: "Es Teh" },
  { key: "kopi", label: "Kopi" },
  { key: "paket", label: "Paket" },
];

function FoodCategorySvg({
  kind,
  tick,
  reduced,
}: {
  kind: MenuFilterKey;
  tick: number;
  reduced: boolean;
}) {
  const play = tick > 0 && !reduced;
  const key = `${kind}-${tick}`;

  const bounce = { duration: 0.58, ease: [0.22, 1, 0.36, 1] as const };

  switch (kind) {
    case "mie":
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.g
            style={{ transformOrigin: "32px 30px" }}
            animate={play ? { y: [0, -10, 1, 0] } : undefined}
            transition={{ duration: 0.58, times: [0, 0.42, 0.78, 1], ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M16 28C20 18 26 18 29 27C32 16 40 16 43 27C46 19 50 21 51 28" stroke="#FFD60A" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M22 14L44 20M22 20L46 14" stroke="#0B0F17" strokeWidth="3.2" strokeLinecap="round" />
          </motion.g>
          <motion.g
            style={{ transformOrigin: "32px 44px" }}
            animate={play ? { rotate: [0, -7, 6, -3, 0] } : undefined}
            transition={{ duration: 0.6 }}
          >
            <path d="M12 30H52C52 43 43.2 52 32 52C20.8 52 12 43 12 30Z" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
            <path d="M22 40H42" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          </motion.g>
        </svg>
      );
    case "nasi":
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <ellipse cx="32" cy="40" rx="22" ry="12" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" />
          <path d="M14 38C16 26 24 20 32 20C40 20 48 26 50 38" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
          <motion.g
            style={{ transformOrigin: "32px 30px" }}
            animate={play ? { y: [0, -16, 0], rotate: [0, 180, 360] } : undefined}
            transition={{ duration: 0.62, times: [0, 0.5, 1], ease: [0.22, 1, 0.36, 1] }}
          >
            <ellipse cx="32" cy="30" rx="9" ry="5" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="3" />
            <circle cx="32" cy="30" r="3" fill="#FFD60A" />
          </motion.g>
        </svg>
      );
    case "kentang":
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.rect
            x="20" y="10" width="7" height="26" rx="3" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3"
            style={{ transformOrigin: "23.5px 23px" }}
            animate={play ? { y: [0, -11, 0], rotate: [-10, -22, -10] } : { rotate: -10 }}
            transition={{ duration: 0.5, delay: 0 }}
          />
          <motion.rect
            x="29" y="8" width="7" height="28" rx="3" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3"
            style={{ transformOrigin: "32.5px 22px" }}
            animate={play ? { y: [0, -13, 0] } : undefined}
            transition={{ duration: 0.5, delay: 0.08 }}
          />
          <motion.rect
            x="38" y="11" width="7" height="25" rx="3" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3"
            style={{ transformOrigin: "41.5px 23px" }}
            animate={play ? { y: [0, -10, 0], rotate: [9, 21, 9] } : { rotate: 9 }}
            transition={{ duration: 0.5, delay: 0.16 }}
          />
          <path d="M16 26H48L44 52C43.5 54.5 41.5 56 39 56H25C22.5 56 20.5 54.5 20 52L16 26Z" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
          <circle cx="32" cy="41" r="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3" />
        </svg>
      );
    case "roti":
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.g
            style={{ transformOrigin: "32px 48px" }}
            animate={play ? { y: [0, -13, 2, -4, 0], scaleY: [1, 1.08, 0.92, 1.02, 1] } : undefined}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M14 25C14 18 20 14 27 14H37C44 14 50 18 50 25C50 28 48 31 46 33V48C46 51 43.5 53 40.5 53H23.5C20.5 53 18 51 18 48V33C16 31 14 28 14 25Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
            <rect x="24" y="25" width="16" height="20" rx="4" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="3" />
            <path d="M27 33C30 36 34 36 37 33" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
          </motion.g>
        </svg>
      );
    case "es-teh":
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.path
            d="M35 16L42 7L49 6"
            stroke="#FFD60A"
            strokeWidth="4"
            strokeLinecap="round"
            style={{ transformOrigin: "35px 16px" }}
            animate={play ? { rotate: [0, -16, 12, -6, 0] } : undefined}
            transition={bounce}
          />
          <path d="M18 18H46L42 52C41.6 54.5 39.5 56 37 56H27C24.5 56 22.4 54.5 22 52L18 18Z" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
          <motion.rect
            x="24" y="28" width="8" height="8" rx="2" fill="#CFE8FF" stroke="#0B0F17" strokeWidth="2.5"
            style={{ transformOrigin: "28px 32px" }}
            animate={play ? { y: [0, -10, 2, 0], rotate: [-12, 12, -12] } : { rotate: -12 }}
            transition={{ duration: 0.56 }}
          />
          <motion.rect
            x="33" y="37" width="8" height="8" rx="2" fill="#CFE8FF" stroke="#0B0F17" strokeWidth="2.5"
            style={{ transformOrigin: "37px 41px" }}
            animate={play ? { y: [0, -8, 1, 0], rotate: [14, -10, 14] } : { rotate: 14 }}
            transition={{ duration: 0.56, delay: 0.08 }}
          />
          <path d="M15 18C15 14.5 17.5 13 20 13H44C46.5 13 49 14.5 49 18H15Z" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="3.5" />
        </svg>
      );
    case "kopi":
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.g
            animate={play ? { y: [0, -7, -11], opacity: [1, 1, 0, 1] } : undefined}
            transition={{ duration: 0.62 }}
          >
            <path d="M23 14C21 17 25 18 23 21M33 12C31 15 35 16 33 19" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
          </motion.g>
          <motion.g
            style={{ transformOrigin: "29px 50px" }}
            animate={play ? { rotate: [0, -8, 7, -3, 0] } : undefined}
            transition={bounce}
          >
            <path d="M15 24H43V39C43 46.7 36.7 53 29 53C21.3 53 15 46.7 15 39V24Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
            <path d="M43 27H47C50.5 27 53 29.5 53 33C53 36.5 50.5 39 47 39H43" stroke="#0B0F17" strokeWidth="4" strokeLinecap="round" />
          </motion.g>
        </svg>
      );
    case "paket":
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.circle
            cx="32" cy="24" r="7" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3"
            animate={play ? { y: [0, -12, 0], scale: [1, 1.15, 1] } : undefined}
            transition={{ duration: 0.56 }}
          />
          <rect x="12" y="31" width="40" height="21" rx="6" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" />
          <path d="M32 31V52" stroke="#FFD60A" strokeWidth="5" />
          <motion.g
            style={{ transformOrigin: "12px 31px" }}
            animate={play ? { rotate: [0, -24, 3, 0], y: [0, -4, 0] } : undefined}
            transition={{ duration: 0.58 }}
          >
            <rect x="12" y="22" width="40" height="9" rx="3" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" />
            <path d="M32 22V31" stroke="#FFD60A" strokeWidth="5" />
            <path d="M32 22C26 22 21 18 22 14C23 10 29 12 32 22ZM32 22C38 22 43 18 42 14C41 10 35 12 32 22Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3" strokeLinejoin="round" />
          </motion.g>
        </svg>
      );
    case "semua":
    default:
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.rect x="10" y="10" width="19" height="19" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4"
            style={{ transformOrigin: "19.5px 19.5px" }}
            animate={play ? { y: [0, -6, 0], scale: [1, 1.12, 1] } : undefined}
            transition={{ duration: 0.36, delay: 0 }}
          />
          <motion.rect x="35" y="10" width="19" height="19" rx="6" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4"
            style={{ transformOrigin: "44.5px 19.5px" }}
            animate={play ? { y: [0, -6, 0], scale: [1, 1.12, 1] } : undefined}
            transition={{ duration: 0.36, delay: 0.06 }}
          />
          <motion.rect x="10" y="35" width="19" height="19" rx="6" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4"
            style={{ transformOrigin: "19.5px 44.5px" }}
            animate={play ? { y: [0, -6, 0], scale: [1, 1.12, 1] } : undefined}
            transition={{ duration: 0.36, delay: 0.12 }}
          />
          <motion.rect x="35" y="35" width="19" height="19" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4"
            style={{ transformOrigin: "44.5px 44.5px" }}
            animate={play ? { y: [0, -6, 0], scale: [1, 1.12, 1] } : undefined}
            transition={{ duration: 0.36, delay: 0.18 }}
          />
        </svg>
      );
  }
}

function FoodBundleIllustration() {
  return (
    <svg width="240" height="210" viewBox="0 0 250 220" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="mx-auto">
      <ellipse cx="125" cy="194" rx="84" ry="16" fill="rgba(56, 189, 248, 0.14)" />
      <path d="M148 56L164 26L182 22" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
      <path d="M126 62H186L178 152C177.2 158.8 171.4 164 164.5 164H147.5C140.6 164 134.8 158.8 134 152L126 62Z" fill="#38BDF8" stroke="#0B0F17" strokeWidth="5.5" strokeLinejoin="round" />
      <path d="M120 62C120 55 125 50 132 50H180C187 50 192 55 192 62H120Z" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="5" />
      <rect x="64" y="48" width="12" height="58" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4.5" transform="rotate(-12 64 48)" />
      <rect x="80" y="38" width="12" height="62" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4.5" transform="rotate(-3 80 38)" />
      <path d="M54 90H122L114 162C113.2 168 108 172 102 172H74C68 172 62.8 168 62 162L54 90Z" fill="#1E3A5F" stroke="#0B0F17" strokeWidth="5.5" strokeLinejoin="round" />
      <path d="M112 134H198C198 163 178.7 184 155 184C131.3 184 112 163 112 134Z" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="5.5" strokeLinejoin="round" />
      <path d="M122 130C128 116 140 116 146 128C152 114 166 114 172 128C178 118 186 120 189 130" stroke="#FFD60A" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function shortMenuTitle(name: string): string {
  const cleaned = name
    .replace(/\s*\([^)]*\)/g, "")
    .replace("Indomie Goreng Telor + Kornet", "Indomie Telor")
    .replace("Kentang Goreng + Saus Keju", "Kentang Keju")
    .replace("Roti Bakar Coklat Keju", "Roti Bakar")
    .replace("Nasi Goreng Kampung Bu Is", "Nasi Goreng")
    .replace("Bakmi Ayam Pangsit Rebus", "Bakmi Ayam")
    .replace("Dimsum Siomay Kukus", "Dimsum Kukus")
    .replace("Es Kopi Susu Gula Aren", "Es Kopi Susu")
    .replace("Iced Matcha Latte", "Matcha Latte")
    .replace("Paket Geprek + Nasi + Es Teh", "Paket Geprek")
    .replace("Rice Bowl Chicken Katsu", "Chicken Katsu")
    .replace("Es Teh Manis Jumbo", "Es Teh Jumbo")
    .replace("Martabak Mini Keju Kacang", "Martabak Mini")
    .replace("Air Mineral Dingin 600ml", "Air Mineral");
  return cleaned.trim();
}

const FOOD_OBJECT_POS: Record<string, string> = {
  "fd-air-mineral": "center 60%",
  "fd-es-teh-jumbo": "center 40%",
  "fd-kopi-kosi": "center 55%",
  "fd-matcha-latte": "center 55%",
  "fd-kentang-crispy": "center 55%",
  "fd-indomie-telor": "center 50%",
  "fd-nasgor-bu-is": "center 50%",
  "fd-bakmi-ayam": "center 50%",
  "fd-dimsum-mix": "center 55%",
  "fd-roti-bakar": "center 55%",
  "fd-martabak-mini": "center 55%",
  "fd-paket-duel": "center 50%",
  "fd-paket-squad": "center 50%",
  "fd-geprek-original": "center 50%",
  "fd-ricebowl-katsu": "center 50%",
};

function BentoMenuCard({
  item,
  qty,
  gridClass,
  onOpenDetail,
  onAdd,
  onDec,
}: {
  item: FoodItem;
  qty: number;
  gridClass: string;
  onOpenDetail: () => void;
  onAdd: () => void;
  onDec: () => void;
}) {
  return (
    <article
      onClick={onOpenDetail}
      className={`group relative cursor-pointer overflow-hidden rounded-[18px] bg-[#1C2A3F] p-4 ${gridClass}`}
    >
      {/* Top-Left Short Bold Name + Small Yellow Price */}
      <div className="relative z-10 max-w-[92%]">
        <h3 className="font-display line-clamp-2 text-[17px] leading-[1.15] font-extrabold text-white sm:text-xl">
          {shortMenuTitle(item.name)}
        </h3>
        <p className="font-mono mt-1 text-xs font-extrabold text-[#FFD60A]">
          {formatRupiah(item.price)}
        </p>
      </div>

      {/* Full-bleed Bottom Food Image with smooth top feather into #1C2A3F */}
      <img
        src={item.imageUrl}
        alt={item.name}
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[68%] w-full object-cover transition-transform duration-300 group-hover:scale-105"
        style={{
          objectPosition: FOOD_OBJECT_POS[item.id] ?? "center",
          maskImage: "linear-gradient(to bottom, transparent 0%, #000 45%)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 45%)",
        }}
      />

      {/* Small Circular + / Stepper Button in Bottom-Right Corner */}
      <div
        className="absolute right-3 bottom-3 z-20"
        onClick={(e) => e.stopPropagation()}
      >
        {qty === 0 ? (
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Tambah ${item.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-base font-extrabold text-[#0B0F17] shadow-md transition-transform active:scale-90"
            style={{ backgroundColor: "#CFE8FF" }}
          >
            +
          </button>
        ) : (
          <div className="flex items-center gap-1 rounded-full bg-[#0B0F17]/90 px-1.5 py-0.5 shadow-md">
            <button
              type="button"
              onClick={onDec}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-xs font-bold text-white"
            >
              −
            </button>
            <span className="font-mono min-w-4 text-center text-xs font-extrabold text-white">
              {qty}
            </span>
            <button
              type="button"
              onClick={onAdd}
              className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-[#0B0F17]"
              style={{ backgroundColor: "#FFD60A" }}
            >
              +
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

function TalFoodContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const bookingParam = searchParams.get("booking")?.trim().toUpperCase() ?? "";

  const { stations, bookings, currentUser } = useVenue();

  const [selectedShop, setSelectedShop] = useState<FoodShop | null>(null);
  const [detailItem, setDetailItem] = useState<FoodItem | null>(null);
  const [filterKey, setFilterKey] = useState<MenuFilterKey>("semua");
  const [query, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [draftStationId, setDraftStationId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const reducedMotion = Boolean(useReducedMotion());
  const catBtnRefs = useRef<Partial<Record<MenuFilterKey, HTMLButtonElement | null>>>({});
  const [catTicks, setCatTicks] = useState<Partial<Record<MenuFilterKey, number>>>({});
  const [underlineRect, setUnderlineRect] = useState<{ left: number; width: number }>({
    left: 0,
    width: 26,
  });

  const isCartTab = tabParam === "keranjang";

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const btn = catBtnRefs.current[filterKey];
      if (!btn) return;
      const width = 26;
      const left = btn.offsetLeft + (btn.offsetWidth - width) / 2;
      setUnderlineRect({ left, width });
    });
    return () => cancelAnimationFrame(raf);
  }, [filterKey, isCartTab]);

  useEffect(() => {
    document.title = selectedShop
      ? `${selectedShop.name} · Tal.Food`
      : "Tal.Food — Pesan Makanan & Minuman Mabar";
  }, [selectedShop]);
  const selectedStationId =
    draftStationId ?? stations[4]?.id ?? stations[0]?.id ?? "";
  const selectedStationName =
    stations.find((s) => s.id === selectedStationId)?.name ?? "Meja 05";

  const matchesFilter = (item: FoodItem, key: MenuFilterKey): boolean => {
    const n = item.name.toLowerCase();
    switch (key) {
      case "mie":
        return n.includes("mie") || n.includes("bakmi");
      case "nasi":
        return n.includes("nasi") || n.includes("rice") || n.includes("geprek");
      case "kentang":
        return n.includes("kentang");
      case "roti":
        return n.includes("roti") || n.includes("martabak");
      case "es-teh":
        return n.includes("teh");
      case "kopi":
        return n.includes("kopi") || n.includes("matcha");
      case "paket":
        return item.category === "Paket";
      case "semua":
      default:
        return true;
    }
  };

  const filteredShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FOOD_SHOPS.filter((s) => {
      const hasMatchFilter =
        filterKey === "semua" ||
        FOOD_MENU.some((m) => m.shopId === s.id && matchesFilter(m, filterKey));
      if (!hasMatchFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.type.toLowerCase().includes(q) ||
        FOOD_MENU.some(
          (m) => m.shopId === s.id && m.name.toLowerCase().includes(q)
        )
      );
    });
  }, [query, filterKey]);

  const shopMenu = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = selectedShop
      ? FOOD_MENU.filter((m) => m.shopId === selectedShop.id)
      : FOOD_MENU;
    return base.filter((m) => {
      const okFilter = matchesFilter(m, filterKey);
      const okQ =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      return okFilter && okQ;
    });
  }, [selectedShop, filterKey, query]);

  const cartItems = useMemo(
    () =>
      FOOD_MENU.filter((m) => (cart[m.id] ?? 0) > 0).map((m) => ({
        ...m,
        qty: cart[m.id] ?? 0,
      })),
    [cart]
  );

  const totalQty = cartItems.reduce((sum, i) => sum + i.qty, 0);
  const totalIdr = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const handleCheckout = async () => {
    if (submitting || cartItems.length === 0) return;
    setSubmitting(true);
    try {
      const linked = bookingParam
        ? bookings.find((b) => b.code.toUpperCase() === bookingParam)
        : undefined;
      await fetch("/api/food-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingCode: bookingParam || linked?.code || null,
          stationId: selectedStationId || null,
          customerName:
            linked?.customer_name ??
            (currentUser?.nickname !== "Pemain Tamu"
              ? currentUser?.nickname
              : "Pemain Meja"),
          customerPhone: linked?.customer_phone ?? currentUser?.phone ?? "",
          items: cartItems.map((i) => ({
            id: i.id,
            name: i.name,
            price_idr: i.price,
            qty: i.qty,
          })),
          note: note.trim() || null,
        }),
      }).catch(() => {});
    } finally {
      setSubmitting(false);
      setConfirmed(true);
    }
  };

  // Chunk menu items into repeating 4-item bento blocks: left 2 equal, right short + tall
  const bentoChunks: FoodItem[][] = [];
  for (let i = 0; i < shopMenu.length; i += 4) {
    bentoChunks.push(shopMenu.slice(i, i + 4));
  }

  if (confirmed) {
    return (
      <div className="mx-auto flex min-h-[75dvh] w-full max-w-[520px] flex-col items-center justify-center px-6 py-12 text-center">
        <FoodBundleIllustration />
        <h1 className="font-display mt-6 text-3xl leading-tight font-extrabold text-white">
          Pesanan kamu lagi{" "}
          <span style={{ color: "#FFD60A" }}>menuju meja!</span>
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-300">
          Lanjut aja mabarnya, camilan segera datang ke{" "}
          <span className="font-bold text-white">{selectedStationName}</span>.
        </p>
        <button
          type="button"
          onClick={() => {
            setCart({});
            setNote("");
            setConfirmed(false);
            setSelectedShop(null);
            router.push("/makanan");
          }}
          className="mt-8 w-full max-w-xs rounded-full py-3.5 text-sm font-extrabold text-[#0B0F17] transition-transform active:scale-[0.98]"
          style={{ backgroundColor: "#CFE8FF" }}
        >
          Kembali ke Daftar Warung
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pt-3 pb-32 sm:px-6 lg:px-8">
      {/* Header TANPA background box — teks & search bar langsung di atas rays */}
      <header className="pb-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              {(selectedShop || isCartTab) && (
                <button
                  type="button"
                  onClick={() => {
                    if (isCartTab) {
                      router.push("/makanan");
                    } else {
                      setSelectedShop(null);
                      setFilterKey("semua");
                      setSearch("");
                    }
                  }}
                  aria-label="Kembali"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition-colors hover:border-[#38BDF8]"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 12H5M12 19l-7-7 7-7" />
                  </svg>
                </button>
              )}

              <div>
                <p className="text-[10px] font-extrabold tracking-widest text-slate-400">
                  ANTAR KE
                </p>
                <select
                  value={selectedStationId}
                  onChange={(e) => setDraftStationId(e.target.value)}
                  aria-label="Pilih meja tujuan"
                  className="cursor-pointer bg-transparent text-sm font-extrabold text-[#FFD60A] outline-none sm:text-base"
                >
                  {stations.length === 0 ? (
                    <option value="" className="bg-[#121722] text-white">
                      Meja 05
                    </option>
                  ) : (
                    stations.map((s) => (
                      <option
                        key={s.id}
                        value={s.id}
                        className="bg-[#121722] text-white"
                      >
                        {s.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <h1 className="font-display pt-1 text-3xl font-extrabold text-white sm:text-4xl">
              {isCartTab
                ? "Keranjang Pesanan"
                : selectedShop
                  ? selectedShop.name
                  : "Mau pesan dari mana?"}
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-300/85 sm:text-sm">
              {isCartTab
                ? `Antar langsung ke ${selectedStationName}. Pembayaran digabung ke kasir saat sesi selesai.`
                : selectedShop
                  ? `${selectedShop.type} · ${selectedShop.distance} · Estimasi ${selectedShop.eta}`
                  : "Pilih kantin studio atau warung sekitar. Pembayaran digabung ke kasir saat sesi selesai."}
            </p>
          </div>

          {!isCartTab && (
            <form
              onSubmit={(e) => e.preventDefault()}
              className="flex w-full items-center gap-2 rounded-full border border-white/15 bg-[#121722]/75 py-1.5 pr-1.5 pl-4 md:w-80 lg:w-96"
            >
              <input
                type="search"
                value={query}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  selectedShop
                    ? `Cari menu di ${selectedShop.name}...`
                    : "Cari warung atau makanan..."
                }
                className="min-w-0 flex-1 bg-transparent text-xs font-medium text-white outline-none placeholder:text-slate-400 sm:text-sm"
              />
              <button
                type="submit"
                aria-label="Cari"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#0B0F17]"
                style={{ backgroundColor: "#FFD60A" }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            </form>
          )}
        </div>
      </header>

      {/* Kategori Ilustrasi SVG Kartun (TANPA kotak/card + garis meluncur jelly) */}
      {!isCartTab && (
        <div className="no-scrollbar relative mb-7 overflow-x-auto pb-2.5">
          <div className="relative flex w-max gap-5 sm:gap-7">
            {VISUAL_CATEGORIES.map((c) => {
              const active = filterKey === c.key;
              const tick = catTicks[c.key] ?? 0;
              return (
                <motion.button
                  key={c.key}
                  ref={(el) => {
                    catBtnRefs.current[c.key] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setFilterKey(c.key);
                    setCatTicks((prev) => ({
                      ...prev,
                      [c.key]: (prev[c.key] ?? 0) + 1,
                    }));
                  }}
                  animate={
                    tick > 0 && !reducedMotion
                      ? {
                          scaleX: [1, 1.2, 0.85, 1.05, 1],
                          scaleY: [1, 0.8, 1.15, 0.95, 1],
                          y: [0, 3, -9, -2, 0],
                        }
                      : undefined
                  }
                  transition={{
                    duration: 0.6,
                    times: [0, 0.18, 0.45, 0.72, 1],
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex shrink-0 flex-col items-center gap-1.5 pb-1"
                >
                  <FoodCategorySvg
                    kind={c.key}
                    tick={tick}
                    reduced={reducedMotion}
                  />
                  <span
                    className="text-xs font-extrabold whitespace-nowrap"
                    style={{ color: active ? "#FFD60A" : "#CBD5E1" }}
                  >
                    {c.label}
                  </span>
                </motion.button>
              );
            })}

            {/* Satu garis kuning yang meluncur jelly dari kategori lama ke baru */}
            <motion.span
              key={`ul-${filterKey}`}
              aria-hidden="true"
              animate={{
                x: underlineRect.left,
                width: underlineRect.width,
                scaleX: reducedMotion ? 1 : [1, 1.55, 0.9, 1],
              }}
              transition={{
                x: { type: "spring", stiffness: 420, damping: 26, mass: 0.75 },
                scaleX: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
              }}
              className="pointer-events-none absolute bottom-0 left-0 h-[3px] rounded-full"
              style={{
                backgroundColor: "#FFD60A",
                transformOrigin: "center",
              }}
            />
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {isCartTab ? (
          <motion.section
            key="cart-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            {cartItems.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-sm text-slate-300">
                  Keranjang masih kosong. Pilih warung dulu untuk menambah menu.
                </p>
                <button
                  type="button"
                  onClick={() => router.push("/makanan")}
                  className="mt-4 rounded-full px-6 py-2.5 text-sm font-extrabold text-[#0B0F17]"
                  style={{ backgroundColor: "#CFE8FF" }}
                >
                  Pilih Warung
                </button>
              </div>
            ) : (
              <>
                <div className="divide-y divide-white/10 border-y border-white/10">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 py-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          loading="lazy"
                          className="h-16 w-16 rounded-2xl object-cover"
                        />
                        <div>
                          <h3 className="text-sm font-extrabold text-white">
                            {item.name}
                          </h3>
                          <p className="font-mono mt-0.5 text-xs font-bold text-[#38BDF8]">
                            {formatRupiah(item.price)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, -1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-white"
                        >
                          −
                        </button>
                        <span className="font-mono min-w-5 text-center text-sm font-extrabold text-white">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-[#0B0F17]"
                          style={{ backgroundColor: "#FFD60A" }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="max-w-md space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-300">
                      Catatan Pesanan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Contoh: pedas sedang, es sedikit"
                      className="mt-1.5 w-full rounded-full border border-white/15 bg-[#121722]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  <div className="flex items-baseline justify-between pt-2">
                    <span className="text-sm text-slate-300">Total</span>
                    <span className="font-mono text-2xl font-extrabold text-white">
                      {formatRupiah(totalIdr)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCheckout}
                    className="w-full rounded-full py-3.5 text-sm font-extrabold text-[#0B0F17] disabled:opacity-60"
                    style={{ backgroundColor: "#CFE8FF" }}
                  >
                    {submitting ? "Mengirim..." : "Pesan Sekarang"}
                  </button>
                </div>
              </>
            )}
          </motion.section>
        ) : !selectedShop ? (
          /* HALAMAN AWAL: 7 WARUNG dengan CSS maskImage feather (zero seam!) */
          <motion.section
            key="shop-list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-lg font-extrabold text-white sm:text-xl">
                Warung &amp; Kantin Tersedia
              </h2>
              <span className="text-xs font-semibold text-slate-300">
                {filteredShops.length} tempat
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredShops.map((shop) => {
                const isOfficial = Boolean(shop.isOfficial);
                return (
                  <button
                    key={shop.id}
                    type="button"
                    onClick={() => {
                      setSelectedShop(shop);
                      setSearch("");
                    }}
                    className={`group relative flex w-full items-stretch overflow-hidden rounded-[20px] bg-[#121722] text-left transition-transform duration-200 hover:-translate-y-0.5 ${
                      isOfficial
                        ? "official-sheen min-h-[176px] md:col-span-2"
                        : "min-h-[144px] border border-[#232A38] hover:border-[#38BDF8]/50"
                    }`}
                  >
                    {/* Kiri: Teks di atas warna/motif kartu */}
                    <div
                      className={`relative z-10 flex flex-col justify-between p-5 sm:p-6 ${
                        isOfficial ? "w-[62%] sm:w-[54%]" : "w-[62%] sm:w-[58%]"
                      }`}
                    >
                      <div>
                        {isOfficial && (
                          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#FFD60A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B0F17]">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            Official
                          </span>
                        )}
                        <h3
                          className={`font-display font-extrabold text-white ${
                            isOfficial ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
                          }`}
                        >
                          {shop.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#8B93A3] sm:text-sm">
                          {shop.type}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold">
                        <span className="text-[#38BDF8]">{shop.distance}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-300">{shop.eta}</span>
                      </div>
                    </div>

                    {/* Kanan: Foto WARUNG memudar langsung via maskImage (TANPA garis batas/sliver) */}
                    <div
                      className="pointer-events-none absolute top-0 right-0 bottom-0 w-[56%]"
                      style={{
                        maskImage:
                          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.25) 28%, black 62%, black 100%)",
                        WebkitMaskImage:
                          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.25) 28%, black 62%, black 100%)",
                      }}
                    >
                      <img
                        src={shop.image480}
                        srcSet={`${shop.image480} 480w, ${shop.image800} 800w`}
                        sizes="(max-width: 768px) 56vw, 480px"
                        alt={shop.name}
                        loading={isOfficial ? "eager" : "lazy"}
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.section>
        ) : (
          /* HALAMAN MENU: Grid Bento 2 Kolom Berulang (kiri lebih lebar 2 sama tinggi, kanan 1 pendek + 1 tinggi) */
          <motion.section
            key="menu-list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            {shopMenu.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-300">
                Menu tidak ditemukan untuk kategori ini.
              </p>
            ) : (
              bentoChunks.map((chunk, chunkIdx) => (
                <div
                  key={chunkIdx}
                  className="grid h-[440px] gap-3 sm:h-[510px]"
                  style={{
                    gridTemplateColumns: "minmax(0, 57fr) minmax(0, 43fr)",
                    gridTemplateRows: "repeat(6, minmax(0, 1fr))",
                  }}
                >
                  {chunk[0] && (
                    <BentoMenuCard
                      item={chunk[0]}
                      qty={cart[chunk[0].id] ?? 0}
                      gridClass="col-start-1 row-start-1 row-span-3"
                      onOpenDetail={() => setDetailItem(chunk[0])}
                      onAdd={() => updateQty(chunk[0].id, 1)}
                      onDec={() => updateQty(chunk[0].id, -1)}
                    />
                  )}
                  {chunk[1] && (
                    <BentoMenuCard
                      item={chunk[1]}
                      qty={cart[chunk[1].id] ?? 0}
                      gridClass="col-start-1 row-start-4 row-span-3"
                      onOpenDetail={() => setDetailItem(chunk[1])}
                      onAdd={() => updateQty(chunk[1].id, 1)}
                      onDec={() => updateQty(chunk[1].id, -1)}
                    />
                  )}
                  {chunk[2] && (
                    <BentoMenuCard
                      item={chunk[2]}
                      qty={cart[chunk[2].id] ?? 0}
                      gridClass="col-start-2 row-start-1 row-span-2"
                      onOpenDetail={() => setDetailItem(chunk[2])}
                      onAdd={() => updateQty(chunk[2].id, 1)}
                      onDec={() => updateQty(chunk[2].id, -1)}
                    />
                  )}
                  {chunk[3] && (
                    <BentoMenuCard
                      item={chunk[3]}
                      qty={cart[chunk[3].id] ?? 0}
                      gridClass="col-start-2 row-start-3 row-span-4"
                      onOpenDetail={() => setDetailItem(chunk[3])}
                      onAdd={() => updateQty(chunk[3].id, 1)}
                      onDec={() => updateQty(chunk[3].id, -1)}
                    />
                  )}
                </div>
              ))
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Detail Menu Popup */}
      <AnimatePresence>
        {detailItem && (
          <motion.div
            key="detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDetailItem(null)}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <motion.div
              key="detail-card"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm overflow-hidden rounded-[22px] bg-[#1C2A3F] text-white shadow-2xl"
            >
              <div className="relative h-52 w-full bg-[#121722]">
                <img
                  src={detailItem.imageUrl}
                  alt={detailItem.name}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  aria-label="Tutup detail menu"
                  className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-xs font-bold text-white"
                >
                  ✕
                </button>
              </div>
              <div className="space-y-3 p-5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
                    {detailItem.category}
                  </span>
                  {detailItem.badge && (
                    <span className="text-[11px] font-bold text-[#FFD60A]">
                      · {detailItem.badge}
                    </span>
                  )}
                </div>
                <h3 className="font-display text-xl font-extrabold text-white">
                  {detailItem.name}
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  {detailItem.description}
                </p>
                <div className="flex items-center justify-between pt-2">
                  <span className="font-mono text-lg font-extrabold text-[#FFD60A]">
                    {formatRupiah(detailItem.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      updateQty(detailItem.id, 1);
                      setDetailItem(null);
                    }}
                    className="rounded-full px-5 py-2 text-xs font-extrabold text-[#0B0F17]"
                    style={{ backgroundColor: "#CFE8FF" }}
                  >
                    + Tambah ke Keranjang
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bar Keranjang Melayang */}
      <AnimatePresence>
        {!isCartTab && totalQty > 0 && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed right-4 left-4 z-50 mx-auto max-w-[460px]"
            style={{ bottom: "94px" }}
          >
            <div className="flex items-center justify-between gap-3 rounded-full border border-[#232A38] bg-[#121722] py-2 pr-2 pl-5 shadow-2xl">
              <div>
                <p className="text-[11px] font-bold text-[#8B93A3]">
                  {totalQty} item dipilih
                </p>
                <p className="font-mono text-sm font-extrabold text-white">
                  {formatRupiah(totalIdr)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/makanan?tab=keranjang")}
                className="rounded-full px-5 py-2.5 text-xs font-extrabold text-[#0B0F17]"
                style={{ backgroundColor: "#CFE8FF" }}
              >
                Lihat Keranjang
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function MakananPage() {
  return (
    <Suspense fallback={null}>
      <TalFoodContent />
    </Suspense>
  );
}
