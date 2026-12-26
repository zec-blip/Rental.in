"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  FOOD_MENU,
  FOOD_SHOPS,
  type FoodCategory,
  type FoodShop,
} from "@/data/foodMenu";
import { formatRupiah } from "@/lib/domain/codes";
import { useVenue } from "@/lib/realtime/VenueProvider";

const MENU_CATEGORIES: ("Semua" | FoodCategory)[] = [
  "Semua",
  "Makanan",
  "Minuman",
  "Paket",
];

function FoodBundleIllustration() {
  return (
    <svg
      width="240"
      height="210"
      viewBox="0 0 250 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="mx-auto"
    >
      <ellipse cx="125" cy="194" rx="84" ry="16" fill="rgba(56, 189, 248, 0.14)" />
      <g>
        <path d="M148 56L164 26L182 22" stroke="#0B0F17" strokeWidth="5" strokeLinecap="round" />
        <path d="M148 56L164 26L182 22" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
        <path
          d="M126 62H186L178 152C177.2 158.8 171.4 164 164.5 164H147.5C140.6 164 134.8 158.8 134 152L126 62Z"
          fill="#38BDF8"
          stroke="#0B0F17"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <rect x="139" y="80" width="16" height="16" rx="4" fill="#CFE8FF" stroke="#0B0F17" strokeWidth="3.5" transform="rotate(-12 139 80)" />
        <rect x="158" y="102" width="15" height="15" rx="4" fill="#CFE8FF" stroke="#0B0F17" strokeWidth="3.5" transform="rotate(14 158 102)" />
        <path d="M120 62C120 55 125 50 132 50H180C187 50 192 55 192 62H120Z" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="5" strokeLinejoin="round" />
      </g>
      <g>
        <rect x="64" y="48" width="12" height="58" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4.5" transform="rotate(-12 64 48)" />
        <rect x="80" y="38" width="12" height="62" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4.5" transform="rotate(-3 80 38)" />
        <rect x="97" y="44" width="12" height="58" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4.5" transform="rotate(10 97 44)" />
        <path d="M54 90H122L114 162C113.2 168 108 172 102 172H74C68 172 62.8 168 62 162L54 90Z" fill="#1E3A5F" stroke="#0B0F17" strokeWidth="5.5" strokeLinejoin="round" />
        <circle cx="88" cy="128" r="14" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4" />
      </g>
      <g>
        <path d="M42 134C42 119 54 110 72 110H98C116 110 128 119 128 134C128 140 124 145 120 148V172C120 177.5 115.5 182 110 182H60C54.5 182 50 177.5 50 172V148C46 145 42 140 42 134Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="5.5" strokeLinejoin="round" />
        <rect x="61" y="132" width="48" height="36" rx="8" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="4" />
        <path d="M68 144C76 150 94 150 102 144" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
      </g>
      <g>
        <path d="M112 134H198C198 163 178.7 184 155 184C131.3 184 112 163 112 134Z" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="5.5" strokeLinejoin="round" />
        <path d="M122 130C128 116 140 116 146 128C152 114 166 114 172 128C178 118 186 120 189 130" stroke="#FFD60A" strokeWidth="6" strokeLinecap="round" />
        <path d="M128 156H182" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
      </g>
      <path d="M40 72L28 62M48 56L42 42M206 78L218 70M198 118L214 122" stroke="#FFD60A" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function TalFoodContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const bookingParam = searchParams.get("booking")?.trim().toUpperCase() ?? "";

  const { stations, bookings, currentUser } = useVenue();

  const [selectedShop, setSelectedShop] = useState<FoodShop | null>(null);
  const [category, setCategory] = useState<"Semua" | FoodCategory>("Semua");
  const [query, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [draftStationId, setDraftStationId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    document.title = selectedShop
      ? `${selectedShop.name} · Tal.Food`
      : "Tal.Food — Pesan Makanan & Minuman Mabar";
  }, [selectedShop]);

  const isCartTab = tabParam === "keranjang";
  const selectedStationId =
    draftStationId ?? stations[4]?.id ?? stations[0]?.id ?? "";
  const selectedStationName =
    stations.find((s) => s.id === selectedStationId)?.name ?? "Meja 05";

  const filteredShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FOOD_SHOPS;
    return FOOD_SHOPS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.type.toLowerCase().includes(q) ||
        FOOD_MENU.some(
          (m) => m.shopId === s.id && m.name.toLowerCase().includes(q)
        )
    );
  }, [query]);

  const shopMenu = useMemo(() => {
    if (!selectedShop) return [];
    const q = query.trim().toLowerCase();
    return FOOD_MENU.filter((m) => {
      if (m.shopId !== selectedShop.id) return false;
      const matchCat = category === "Semua" || m.category === category;
      const matchQ =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [selectedShop, category, query]);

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

  if (confirmed) {
    return (
      <div
        className="mx-auto flex min-h-[75dvh] w-full max-w-[520px] flex-col items-center justify-center px-6 py-12 text-center"
        style={{ backgroundColor: "#0B0F17" }}
      >
        <FoodBundleIllustration />
        <h1 className="font-display mt-6 text-3xl leading-tight font-extrabold text-white">
          Pesanan kamu lagi{" "}
          <span style={{ color: "#FFD60A" }}>menuju meja!</span>
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#8B93A3]">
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
    <div
      className="mx-auto w-full max-w-[1200px] px-4 pb-32 sm:px-6 lg:px-8"
      style={{ backgroundColor: "#0B0F17" }}
    >
      {/* Header gradasi bersih */}
      <header
        className="-mx-4 rounded-b-[36px] px-5 pt-5 pb-7 sm:mx-0 sm:mt-2 sm:rounded-[28px] sm:px-8 sm:py-8"
        style={{
          background: "linear-gradient(180deg, #14283A 0%, #0F1724 100%)",
        }}
      >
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
                      setCategory("Semua");
                      setSearch("");
                    }
                  }}
                  aria-label="Kembali"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#232A38] bg-[#121722] text-white transition-colors hover:border-[#38BDF8]"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 12H5M12 19l-7-7 7-7" />
                  </svg>
                </button>
              )}

              <div>
                <p className="text-[10px] font-extrabold tracking-widest text-[#8B93A3]">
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

            <h1 className="font-display pt-1 text-2xl font-extrabold text-white sm:text-4xl">
              {isCartTab
                ? "Keranjang Pesanan"
                : selectedShop
                  ? selectedShop.name
                  : "Mau pesan dari mana?"}
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-[#8B93A3] sm:text-sm">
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
              className="flex w-full items-center gap-2 rounded-full border border-[#232A38] bg-[#121722] py-1.5 pr-1.5 pl-4 md:w-80 lg:w-96"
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
                className="min-w-0 flex-1 bg-transparent text-xs font-medium text-white outline-none placeholder:text-[#8B93A3] sm:text-sm"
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

      <AnimatePresence mode="wait">
        {isCartTab ? (
          <motion.section
            key="cart-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="mt-8 space-y-6"
          >
            {cartItems.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-sm text-[#8B93A3]">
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
                <div className="divide-y divide-[#232A38] border-y border-[#232A38]">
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
                    <label className="text-xs font-bold text-[#8B93A3]">
                      Catatan Pesanan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Contoh: pedas sedang, es sedikit"
                      className="mt-1.5 w-full rounded-full border border-[#232A38] bg-[#121722] px-4 py-2.5 text-sm text-white outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  <div className="flex items-baseline justify-between pt-2">
                    <span className="text-sm text-[#8B93A3]">Total</span>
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
          /* HALAMAN AWAL: 7 WARUNG (2 kolom di PC, 1 kolom di HP) */
          <motion.section
            key="shop-list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="mt-8 space-y-5"
          >
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-lg font-extrabold text-white sm:text-xl">
                Warung &amp; Kantin Tersedia
              </h2>
              <span className="text-xs font-semibold text-[#8B93A3]">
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
                      setCategory("Semua");
                      setSearch("");
                    }}
                    className={`group relative flex w-full items-stretch overflow-hidden rounded-[20px] bg-[#121722] text-left transition-transform duration-200 hover:-translate-y-0.5 ${
                      isOfficial
                        ? "official-sheen min-h-[176px] md:col-span-2"
                        : "min-h-[144px] border border-[#232A38] hover:border-[#38BDF8]/50"
                    }`}
                  >
                    {/* Kiri: Teks di atas solid #121722 */}
                    <div
                      className={`relative z-10 flex w-[60%] flex-col justify-between p-5 sm:p-6 ${
                        isOfficial ? "sm:w-[55%]" : "sm:w-[58%]"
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

                    {/* Kanan: Foto WARUNG full-height, feather gradasi ke kiri tanpa garis batas */}
                    <div className="pointer-events-none absolute top-0 right-0 bottom-0 w-[52%]">
                      <img
                        src={shop.image480}
                        srcSet={`${shop.image480} 480w, ${shop.image800} 800w`}
                        sizes="(max-width: 768px) 52vw, 400px"
                        alt={shop.name}
                        loading={isOfficial ? "eager" : "lazy"}
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(to right, #121722 0%, rgba(18, 23, 34, 0.85) 28%, rgba(18, 23, 34, 0.25) 62%, transparent 100%)",
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.section>
        ) : (
          /* HALAMAN MENU WARUNG (3–4 kolom di PC, 1 kolom di HP) */
          <motion.section
            key="menu-list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="mt-8 space-y-6"
          >
            <div className="flex flex-wrap items-center gap-2">
              {MENU_CATEGORIES.map((c) => {
                const active = category === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className="rounded-full px-4 py-1.5 text-xs font-extrabold transition-colors"
                    style={
                      active
                        ? { backgroundColor: "#FFD60A", color: "#0B0F17" }
                        : {
                            backgroundColor: "#121722",
                            color: "#8B93A3",
                            border: "1px solid #232A38",
                          }
                    }
                  >
                    {c}
                  </button>
                );
              })}
            </div>

            {shopMenu.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#8B93A3]">
                Menu tidak ditemukan.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {shopMenu.map((item) => {
                  const qty = cart[item.id] ?? 0;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col overflow-hidden rounded-[20px] border border-[#232A38] bg-[#121722]"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#0B0F17]">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
                              {item.category}
                            </span>
                            {item.badge && (
                              <span className="text-[10px] font-bold text-[#FFD60A]">
                                · {item.badge}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 text-sm font-extrabold text-white">
                            {item.name}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-[#8B93A3]">
                            {item.description}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-[#232A38] pt-3">
                          <span className="font-mono text-sm font-extrabold text-white">
                            {formatRupiah(item.price)}
                          </span>

                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, 1)}
                              className="rounded-full px-3.5 py-1.5 text-xs font-extrabold text-[#0B0F17] transition-transform active:scale-95"
                              style={{ backgroundColor: "#CFE8FF" }}
                            >
                              + Tambah
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 rounded-full border border-[#232A38] bg-[#0B0F17] px-1.5 py-1">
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
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </motion.section>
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
