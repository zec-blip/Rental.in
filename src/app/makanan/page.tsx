"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Kosi } from "@/components/ui/Kosi";
import { formatRupiah } from "@/lib/domain/codes";
import { useVenue } from "@/lib/realtime/VenueProvider";

type MenuCategory = "Semua" | "Makanan" | "Minuman" | "Paket Hemat";

interface TalMenuItem {
  id: string;
  name: string;
  category: Exclude<MenuCategory, "Semua">;
  label?: string;
  description: string;
  price: number;
  image: string;
  isExample?: boolean;
}

const TAL_MENU: TalMenuItem[] = [
  {
    id: "fd-indomie-telor",
    name: "Indomie Goreng Telor + Kornet",
    category: "Makanan",
    label: "Favorit",
    description: "Porsi pas buat ganjal perut di tengah match.",
    price: 15000,
    image: "/food/menu/fd-indomie-telor.webp",
  },
  {
    id: "fd-kentang-crispy",
    name: "Kentang Goreng + Saus Keju",
    category: "Makanan",
    description: "Renyaah, aman dimakan sambil pegang stik.",
    price: 14000,
    image: "/food/menu/fd-kentang-crispy.webp",
  },
  {
    id: "fd-roti-bakar",
    name: "Roti Bakar Coklat Keju",
    category: "Makanan",
    description: "Roti tebal panggang mentega dengan isian melimpah.",
    price: 16000,
    image: "/food/menu/fd-roti-bakar.webp",
  },
  {
    id: "fd-es-teh-jumbo",
    name: "Es Teh Manis Jumbo (contoh)",
    category: "Minuman",
    label: "Segar",
    description: "Teh manis dingin ukuran besar buat nemenin sesi panjang.",
    price: 7000,
    image: "/food/menu/fd-es-teh-jumbo.webp",
    isExample: true,
  },
  {
    id: "fd-kopi-kosi",
    name: "Es Kopi Susu Kosi (contoh)",
    category: "Minuman",
    label: "Best Seller",
    description: "Kopi susu gula aren dingin biar makin fokus push rank.",
    price: 14000,
    image: "/food/menu/fd-kopi-kosi.webp",
    isExample: true,
  },
  {
    id: "fd-paket-duel",
    name: "Paket Duel Berdua (contoh)",
    category: "Paket Hemat",
    label: "Hemat",
    description: "2 Kentang Goreng + 2 Es Teh Manis Jumbo.",
    price: 36000,
    image: "/food/menu/fd-paket-duel.webp",
    isExample: true,
  },
  {
    id: "fd-paket-squad",
    name: "Paket Squad Ramean (contoh)",
    category: "Paket Hemat",
    label: "Ramean",
    description: "Mix platter + 4 Es Teh Manis Jumbo untuk 1 meja.",
    price: 62000,
    image: "/food/menu/fd-paket-squad.webp",
    isExample: true,
  },
];

const CATEGORIES: { key: MenuCategory; label: string }[] = [
  { key: "Semua", label: "Semua Menu" },
  { key: "Makanan", label: "Makanan" },
  { key: "Minuman", label: "Minuman" },
  { key: "Paket Hemat", label: "Paket Hemat" },
];

function CategoryIcon({ cat }: { cat: MenuCategory }) {
  switch (cat) {
    case "Makanan":
      return (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12h16a8 8 0 0 1-16 0Z" />
          <path d="M8 5l2 7M14 5l-1 7M18 7l-2 5" />
        </svg>
      );
    case "Minuman":
      return (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8h12l-1.2 11a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6 8Z" />
          <path d="M12 8V4l4-1" />
        </svg>
      );
    case "Paket Hemat":
      return (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z" />
          <line x1="7" y1="7" x2="7.01" y2="7" />
        </svg>
      );
    case "Semua":
    default:
      return (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="2" />
          <rect x="14" y="3" width="7" height="7" rx="2" />
          <rect x="3" y="14" width="7" height="7" rx="2" />
          <rect x="14" y="14" width="7" height="7" rx="2" />
        </svg>
      );
  }
}

function FoodBundleIllustration() {
  return (
    <svg
      width="250"
      height="220"
      viewBox="0 0 250 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="mx-auto"
    >
      {/* Bayangan oval */}
      <ellipse cx="125" cy="194" rx="84" ry="16" fill="rgba(56, 189, 248, 0.14)" />

      {/* Gelas Es Teh (biru-cyan) */}
      <g>
        <path
          d="M148 56L164 26L182 22"
          stroke="#0B0F17"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M148 56L164 26L182 22"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M126 62H186L178 152C177.2 158.8 171.4 164 164.5 164H147.5C140.6 164 134.8 158.8 134 152L126 62Z"
          fill="#38BDF8"
          stroke="#0B0F17"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <rect x="139" y="80" width="16" height="16" rx="4" fill="#CFE8FF" stroke="#0B0F17" strokeWidth="3.5" transform="rotate(-12 139 80)" />
        <rect x="158" y="102" width="15" height="15" rx="4" fill="#CFE8FF" stroke="#0B0F17" strokeWidth="3.5" transform="rotate(14 158 102)" />
        <path
          d="M120 62C120 55 125 50 132 50H180C187 50 192 55 192 62H120Z"
          fill="#FFFFFF"
          stroke="#0B0F17"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      </g>

      {/* Kantong Kentang Goreng (kuning) */}
      <g>
        <rect x="64" y="48" width="12" height="58" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4.5" transform="rotate(-12 64 48)" />
        <rect x="80" y="38" width="12" height="62" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4.5" transform="rotate(-3 80 38)" />
        <rect x="97" y="44" width="12" height="58" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4.5" transform="rotate(10 97 44)" />
        <path
          d="M54 90H122L114 162C113.2 168 108 172 102 172H74C68 172 62.8 168 62 162L54 90Z"
          fill="#1E3A5F"
          stroke="#0B0F17"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <circle cx="88" cy="128" r="14" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4" />
      </g>

      {/* Roti Bakar */}
      <g>
        <path
          d="M42 134C42 119 54 110 72 110H98C116 110 128 119 128 134C128 140 124 145 120 148V172C120 177.5 115.5 182 110 182H60C54.5 182 50 177.5 50 172V148C46 145 42 140 42 134Z"
          fill="#FFD60A"
          stroke="#0B0F17"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <rect x="61" y="132" width="48" height="36" rx="8" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="4" />
        <path d="M68 144C76 150 94 150 102 144" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
      </g>

      {/* Mangkuk Mie */}
      <g>
        <path
          d="M112 134H198C198 163 178.7 184 155 184C131.3 184 112 163 112 134Z"
          fill="#FFFFFF"
          stroke="#0B0F17"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <path d="M122 130C128 116 140 116 146 128C152 114 166 114 172 128C178 118 186 120 189 130" stroke="#FFD60A" strokeWidth="6" strokeLinecap="round" />
        <path d="M128 156H182" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
      </g>

      {/* Aksen garis gerak */}
      <path d="M40 72L28 62M48 56L42 42M206 78L218 70M198 118L214 122" stroke="#FFD60A" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function TalFoodContent() {
  const searchParams = useSearchParams();
  const bookingParam = searchParams.get("booking")?.trim().toUpperCase() ?? "";
  const { stations, bookings, currentUser } = useVenue();

  const [screen, setScreen] = useState<"home" | "menu" | "confirmed">("home");
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory>("Semua");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [draftStationId, setDraftStationId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedStationId =
    draftStationId ?? stations[4]?.id ?? stations[0]?.id ?? "";

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TAL_MENU.filter((item) => {
      const matchCat =
        selectedCategory === "Semua" || item.category === selectedCategory;
      const matchQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [selectedCategory, search]);

  const cartItems = useMemo(() => {
    return TAL_MENU.filter((m) => (cart[m.id] ?? 0) > 0).map((m) => ({
      ...m,
      qty: cart[m.id] ?? 0,
    }));
  }, [cart]);

  const totalQty = cartItems.reduce((acc, i) => acc + i.qty, 0);
  const totalIdr = cartItems.reduce((acc, i) => acc + i.price * i.qty, 0);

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

  const openMenuWith = (cat: MenuCategory, presetQuery = "") => {
    setSelectedCategory(cat);
    setSearch(presetQuery);
    setScreen("menu");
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
        }),
      }).catch(() => {});
    } finally {
      setSubmitting(false);
      setScreen("confirmed");
    }
  };

  const selectedStationName =
    stations.find((s) => s.id === selectedStationId)?.name ?? "Meja 05";

  return (
    <div
      className="mx-auto min-h-[calc(100dvh-5rem)] w-full max-w-[430px] pb-36"
      style={{ backgroundColor: "#0B0F17" }}
    >
      <AnimatePresence mode="wait">
        {screen === "confirmed" ? (
          <motion.div
            key="screen-confirmed"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-h-[76dvh] flex-col items-center justify-center px-6 text-center"
          >
            <FoodBundleIllustration />
            <h1 className="font-display mt-6 text-[28px] leading-tight font-extrabold text-white">
              Pesanan kamu lagi{" "}
              <span style={{ color: "#FFD60A" }}>menuju meja!</span>
            </h1>
            <p className="mt-3 max-w-[260px] text-sm leading-relaxed text-[#8B93A3]">
              Lanjut aja mabarnya, camilan segera datang ke{" "}
              <span className="font-bold text-white">{selectedStationName}</span>.
            </p>
            <button
              type="button"
              onClick={() => {
                setCart({});
                setScreen("home");
              }}
              className="mt-8 w-full rounded-full py-3.5 text-sm font-extrabold text-[#0B0F17] transition-transform active:scale-[0.98]"
              style={{ backgroundColor: "#CFE8FF" }}
            >
              Lacak Pesanan
            </button>
          </motion.div>
        ) : (
          <motion.div
            key={screen}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            {/* Header Blok Besar rounded-b-[36px] */}
            <header
              className="rounded-b-[36px] px-5 pt-5 pb-6"
              style={{
                background:
                  "linear-gradient(180deg, #14283A 0%, #0F1724 100%)",
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {screen === "menu" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setScreen("home");
                        setSearch("");
                      }}
                      aria-label="Kembali ke beranda Tal.Food"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-[#232A38] bg-[#121722] text-white"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M19 12H5M12 19l-7-7 7-7" />
                      </svg>
                    </button>
                  ) : (
                    <Link
                      href="/"
                      aria-label="Kembali ke Rental.in"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-[#232A38] bg-[#121722] text-white"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M19 12H5M12 19l-7-7 7-7" />
                      </svg>
                    </Link>
                  )}

                  <div>
                    <p className="text-[10px] font-extrabold tracking-widest text-[#8B93A3]">
                      ANTAR KE
                    </p>
                    <select
                      value={selectedStationId}
                      onChange={(e) => setDraftStationId(e.target.value)}
                      aria-label="Pilih meja tujuan"
                      className="cursor-pointer bg-transparent text-base font-extrabold text-white outline-none"
                    >
                      {stations.length === 0 ? (
                        <option value="" className="bg-[#121722]">
                          Meja 05
                        </option>
                      ) : (
                        stations.map((s) => (
                          <option
                            key={s.id}
                            value={s.id}
                            className="bg-[#121722]"
                          >
                            {s.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[#121722]">
                  <Kosi size={34} mood="happy" />
                </div>
              </div>

              <span className="mt-5 inline-flex items-center rounded-full border border-[#FFD60A]/30 bg-[#FFD60A]/12 px-3 py-1 text-[11px] font-bold text-[#FFD60A]">
                Tal.Food · Antar Langsung ke Meja
              </span>

              <h1 className="font-display mt-3 text-[26px] leading-tight font-extrabold text-white">
                Snack &amp; Minuman Mabar
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8B93A3]">
                Pesan langsung dari meja tanpa jeda main. Pembayaran digabung ke
                kasir saat sesi selesai.
              </p>

              {/* Search Bar Pil (flex layout — tidak pernah bertumpuk!) */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setScreen("menu");
                }}
                className="mt-4 flex items-center gap-2 rounded-full border border-[#232A38] bg-[#121722] py-1.5 pr-1.5 pl-4"
              >
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari makanan atau minuman..."
                  className="min-w-0 flex-1 bg-transparent text-xs font-medium text-white outline-none placeholder:text-[#8B93A3]"
                />
                <button
                  type="submit"
                  aria-label="Cari menu"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#0B0F17]"
                  style={{ backgroundColor: "#FFD60A" }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </button>
              </form>
            </header>

            <div className="space-y-6 px-4">
              {/* Kategori horizontal */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-extrabold text-white">
                    Kategori
                  </h2>
                  <button
                    type="button"
                    onClick={() => openMenuWith("Semua")}
                    className="text-xs font-bold text-[#38BDF8] hover:underline"
                  >
                    Lihat semua
                  </button>
                </div>

                <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                  {CATEGORIES.map((c) => {
                    const active = selectedCategory === c.key;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(c.key);
                          if (screen === "home" && c.key !== "Semua") {
                            setScreen("menu");
                          }
                        }}
                        className="flex w-[78px] shrink-0 flex-col items-center gap-2"
                      >
                        <span
                          className="flex h-16 w-16 items-center justify-center rounded-[20px] border transition-colors"
                          style={
                            active
                              ? {
                                  backgroundColor: "#FFD60A",
                                  borderColor: "#FFD60A",
                                  color: "#0B0F17",
                                }
                              : {
                                  backgroundColor: "#121722",
                                  borderColor: "#232A38",
                                  color: "#FFFFFF",
                                }
                          }
                        >
                          <CategoryIcon cat={c.key} />
                        </span>
                        <span
                          className="text-[11px] font-bold"
                          style={{ color: active ? "#FFD60A" : "#8B93A3" }}
                        >
                          {c.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {screen === "home" ? (
                <>
                  {/* Grid Bento 2 Kolom (kiri lebih lebar) */}
                  <section
                    className="grid gap-3.5"
                    style={{ gridTemplateColumns: "1.18fr 1fr" }}
                  >
                    {/* Kolom Kiri */}
                    <div className="flex flex-col gap-3.5">
                      <button
                        type="button"
                        onClick={() => openMenuWith("Makanan", "Indomie")}
                        className="flex h-[184px] flex-col justify-between overflow-hidden rounded-[20px] border border-[#232A38] bg-[#121722] p-4 pb-0 text-left transition-transform active:scale-[0.98]"
                      >
                        <span className="font-display text-lg font-extrabold text-white">
                          Indomie
                        </span>
                        <img
                          src="/food/menu/fd-indomie-telor.webp"
                          alt="Indomie Goreng Telor + Kornet"
                          className="mx-auto h-[126px] w-[126px] rounded-t-2xl object-cover"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => openMenuWith("Makanan", "Roti Bakar")}
                        className="flex h-[184px] flex-col justify-between overflow-hidden rounded-[20px] border border-[#232A38] bg-[#121722] p-4 pb-0 text-left transition-transform active:scale-[0.98]"
                      >
                        <span className="font-display text-lg font-extrabold text-white">
                          Roti Bakar
                        </span>
                        <img
                          src="/food/menu/fd-roti-bakar.webp"
                          alt="Roti Bakar Coklat Keju"
                          className="mx-auto h-[126px] w-[126px] rounded-t-2xl object-cover"
                        />
                      </button>
                    </div>

                    {/* Kolom Kanan */}
                    <div className="flex flex-col gap-3.5">
                      <button
                        type="button"
                        onClick={() => openMenuWith("Minuman")}
                        className="flex h-[152px] flex-col justify-between overflow-hidden rounded-[20px] border border-[#232A38] bg-[#121722] p-4 pb-0 text-left transition-transform active:scale-[0.98]"
                      >
                        <span className="font-display text-base font-extrabold text-white">
                          Minuman
                        </span>
                        <img
                          src="/food/menu/fd-kopi-kosi.webp"
                          alt="Minuman Dingin"
                          className="mx-auto h-[98px] w-[110px] rounded-t-2xl object-cover"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => openMenuWith("Makanan", "Kentang")}
                        className="flex h-[216px] flex-col justify-between overflow-hidden rounded-[20px] border border-[#232A38] bg-[#121722] p-4 pb-0 text-left transition-transform active:scale-[0.98]"
                      >
                        <span className="font-display text-base leading-tight font-extrabold text-white">
                          Kentang Goreng
                        </span>
                        <img
                          src="/food/menu/fd-kentang-crispy.webp"
                          alt="Kentang Goreng + Saus Keju"
                          className="mx-auto h-[142px] w-full rounded-t-2xl object-cover"
                        />
                      </button>
                    </div>
                  </section>

                  <button
                    type="button"
                    onClick={() => openMenuWith("Semua")}
                    className="w-full rounded-full py-3.5 text-sm font-extrabold text-[#0B0F17] transition-transform active:scale-[0.98]"
                    style={{ backgroundColor: "#CFE8FF" }}
                  >
                    Lihat Semua Menu
                  </button>
                </>
              ) : (
                /* Tampilan Daftar Menu */
                <section className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-extrabold text-white">
                      {selectedCategory === "Semua"
                        ? "Semua Menu"
                        : selectedCategory}
                    </h2>
                    <span className="text-xs font-semibold text-[#8B93A3]">
                      {filteredMenu.length} item
                    </span>
                  </div>

                  {filteredMenu.length === 0 ? (
                    <div className="rounded-[20px] border border-[#232A38] bg-[#121722] p-6 text-center text-xs text-[#8B93A3]">
                      Menu tidak ditemukan. Coba kata kunci lain.
                    </div>
                  ) : (
                    filteredMenu.map((item) => {
                      const qty = cart[item.id] ?? 0;
                      return (
                        <article
                          key={item.id}
                          className="overflow-hidden rounded-[20px] border border-[#232A38] bg-[#121722] p-4"
                        >
                          <div className="flex gap-3.5">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#38BDF8]">
                                  {item.category}
                                </span>
                                {item.label && (
                                  <span className="rounded-full bg-[#FFD60A]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#FFD60A]">
                                    {item.label}
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-1.5 text-sm font-extrabold text-white">
                                {item.name}
                              </h3>
                              <p className="mt-1 text-xs leading-relaxed text-[#8B93A3]">
                                {item.description}
                              </p>
                            </div>
                          </div>

                          <div className="my-3 h-px bg-[#232A38]" />

                          <div className="flex items-center justify-between">
                            <span className="font-mono text-base font-extrabold text-white">
                              {formatRupiah(item.price)}
                            </span>

                            {qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => updateQty(item.id, 1)}
                                className="rounded-full px-4 py-2 text-xs font-extrabold text-[#0B0F17] transition-transform active:scale-95"
                                style={{ backgroundColor: "#CFE8FF" }}
                              >
                                + Tambah
                              </button>
                            ) : (
                              <div className="flex items-center gap-2 rounded-full border border-[#232A38] bg-[#0B0F17] px-2 py-1">
                                <button
                                  type="button"
                                  onClick={() => updateQty(item.id, -1)}
                                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white"
                                >
                                  −
                                </button>
                                <span className="font-mono min-w-4 text-center text-xs font-extrabold text-white">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQty(item.id, 1)}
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
                    })
                  )}
                </section>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bar Keranjang Melayang di Atas Navigasi */}
      <AnimatePresence>
        {screen !== "confirmed" && totalQty > 0 && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-0 left-0 z-50 mx-auto w-full max-w-[430px] px-4"
            style={{ bottom: "92px" }}
          >
            <div className="flex items-center justify-between gap-3 rounded-full border border-[#232A38] bg-[#121722]/95 py-2 pr-2 pl-5 shadow-2xl backdrop-blur-md">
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
                disabled={submitting}
                onClick={handleCheckout}
                className="rounded-full px-5 py-2.5 text-xs font-extrabold text-[#0B0F17] transition-transform active:scale-95 disabled:opacity-60"
                style={{ backgroundColor: "#CFE8FF" }}
              >
                {submitting ? "Memproses..." : "Pesan Sekarang"}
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
