"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { TalFoodMascot } from "@/components/ui/TalFoodMascot";
import {
  FOOD_MENU,
  FOOD_SHOPS,
  SHOP_GROUPS,
  type FoodCategory,
  type FoodShop,
  type ShopGroup,
} from "@/data/foodMenu";
import { formatRupiah } from "@/lib/domain/codes";
import { useVenue } from "@/lib/realtime/VenueProvider";

interface FoodOrderRecord {
  id: string;
  booking_code?: string | null;
  station_id?: string | null;
  customer_name: string;
  customer_phone?: string | null;
  items: { id: string; name: string; price_idr: number; qty: number }[];
  total_idr: number;
  note?: string | null;
  status: string;
  created_at: string;
}

const CATEGORIES: { key: "Semua" | FoodCategory; label: string }[] = [
  { key: "Semua", label: "Semua" },
  { key: "Makanan", label: "Makanan" },
  { key: "Minuman", label: "Minuman" },
  { key: "Paket", label: "Paket" },
];

function GroupIcon({ group }: { group: ShopGroup }) {
  switch (group) {
    case "kantin":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10h18M5 10v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9M4 6l2-3h12l2 3v4H4V6Z" />
        </svg>
      );
    case "mie":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12h16a8 8 0 0 1-16 0ZM8 4l2 8M14 4l-1 8M18 6l-2 6" />
        </svg>
      );
    case "kopi":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z" />
          <path d="M17 9h2a2.5 2.5 0 0 1 0 5h-2M8 3v2M12 3v2" />
        </svg>
      );
    case "pedas":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3c2 3 5 4.8 5 9a5 5 0 0 1-10 0c0-2.5 1.2-4.2 2.2-5.4-.1 1.4.8 2.4 1.8 2.4-.2-2-.6-3.8 1-6Z" />
        </svg>
      );
    case "cemilan":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 11a8 8 0 0 1 16 0v2a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-2Z" />
          <path d="M7 16v3M17 16v3" />
        </svg>
      );
    case "all":
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="2" />
          <rect x="14" y="3" width="7" height="7" rx="2" />
          <rect x="3" y="14" width="7" height="7" rx="2" />
          <rect x="14" y="14" width="7" height="7" rx="2" />
        </svg>
      );
  }
}

function TalFoodContent() {
  const searchParams = useSearchParams();
  const bookingParam = searchParams.get("booking")?.trim().toUpperCase() ?? "";

  const { stations, bookings, currentUser } = useVenue();

  const [selectedShop, setSelectedShop] = useState<FoodShop | null>(null);
  const [shopGroup, setShopGroup] = useState<ShopGroup>("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"Semua" | FoodCategory>("Semua");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [draftBookingCode, setDraftBookingCode] = useState<string | null>(null);
  const [draftStationId, setDraftStationId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [orders, setOrders] = useState<FoodOrderRecord[]>([]);

  const activeBookings = useMemo(() => {
    return bookings.filter(
      (b) =>
        b.user_id === currentUser?.id &&
        (b.status === "checked_in" || b.status === "confirmed")
    );
  }, [bookings, currentUser?.id]);

  const defaultBooking = useMemo(() => {
    if (bookingParam) {
      return (
        bookings.find((b) => b.code.toUpperCase() === bookingParam) ?? null
      );
    }
    return (
      activeBookings.find((b) => b.status === "checked_in") ??
      activeBookings[0] ??
      null
    );
  }, [bookingParam, bookings, activeBookings]);

  const selectedBookingCode =
    draftBookingCode ?? (bookingParam || defaultBooking?.code || "");
  const selectedStationId =
    draftStationId ?? defaultBooking?.station_id ?? "";
  const customerName =
    draftName ??
    defaultBooking?.customer_name ??
    currentUser?.nickname ??
    "";
  const customerPhone =
    defaultBooking?.customer_phone ??
    currentUser?.phone ??
    "";

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/food-orders");
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        orders?: FoodOrderRecord[];
      } | null;
      if (json?.ok && Array.isArray(json.orders)) {
        setOrders(json.orders);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/food-orders")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (json: { ok?: boolean; orders?: FoodOrderRecord[] } | null) => {
          if (active && json?.ok && Array.isArray(json.orders)) {
            setOrders(json.orders);
          }
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FOOD_SHOPS.filter((s) => {
      const matchGroup = shopGroup === "all" || s.group === shopGroup;
      if (!matchGroup) return false;
      if (!q) return true;
      const inShop =
        s.name.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q);
      const inMenu = FOOD_MENU.some(
        (m) => m.shopId === s.id && m.name.toLowerCase().includes(q)
      );
      return inShop || inMenu;
    });
  }, [shopGroup, query]);

  const shopMenu = useMemo(() => {
    if (!selectedShop) return [];
    const q = query.trim().toLowerCase();
    const byShop = FOOD_MENU.filter((m) => m.shopId === selectedShop.id);
    return byShop.filter((m) => {
      const matchCat = category === "Semua" || m.category === category;
      const matchQ =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [selectedShop, category, query]);

  const cartItems = useMemo(() => {
    return FOOD_MENU.filter((m) => (cart[m.id] ?? 0) > 0).map((m) => ({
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

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cartItems.length === 0) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/food-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingCode: selectedBookingCode || null,
          stationId: selectedStationId || null,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          items: cartItems.map((i) => ({
            id: i.id,
            name: i.name,
            price_idr: i.price,
            qty: i.qty,
          })),
          note: note.trim() || null,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!res.ok || !json?.ok) {
        setFeedback(json?.error ?? "Gagal mengirim pesanan makanan.");
        return;
      }
      setCart({});
      setNote("");
      setFeedback("Pesanan diterima! Segera disiapkan & diantar ke mejamu.");
      void loadOrders();
    } finally {
      setSubmitting(false);
    }
  };

  const selectedStationName =
    stations.find((s) => s.id === selectedStationId)?.name ?? "Pilih Meja";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-4 sm:px-6 sm:py-6">
      {/* Top Delivery Header + Search (ala referensi dengan palet Dark Studio) */}
      <div className="rounded-3xl border border-white/10 bg-[#13151C] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {selectedShop ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedShop(null);
                  setCategory("Semua");
                }}
                aria-label="Kembali ke daftar warung"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-200 transition-colors hover:bg-white/[0.1]"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
              </button>
            ) : (
              <TalFoodMascot size={46} className="shrink-0" />
            )}

            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#38BDF8]">
                {selectedShop ? `${selectedShop.distance} · ${selectedShop.eta}` : "Antar ke Meja"}
              </p>
              <div className="mt-0.5 flex items-center gap-2">
                {selectedShop ? (
                  <h1 className="font-display text-2xl sm:text-3xl">
                    {selectedShop.name}
                  </h1>
                ) : (
                  <select
                    value={selectedStationId}
                    onChange={(e) => setDraftStationId(e.target.value)}
                    aria-label="Pilih meja tujuan"
                    className="font-display cursor-pointer bg-transparent text-xl text-white outline-none sm:text-2xl"
                  >
                    <option value="" className="bg-[#13151C] text-sm">
                      Pilih Meja Tujuan
                    </option>
                    {stations.map((s) => (
                      <option
                        key={s.id}
                        value={s.id}
                        className="bg-[#13151C] text-sm"
                      >
                        {s.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          <div className="w-full sm:w-80">
            <div className="relative">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  selectedShop
                    ? `Cari menu di ${selectedShop.shortName}...`
                    : "Cari warung atau makanan..."
                }
                className="w-full rounded-full border border-white/10 bg-[#0B0C10] py-2.5 pr-4 pl-10 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#38BDF8]"
              />
            </div>
          </div>
        </div>
      </div>

      {!selectedShop ? (
        <>
          {/* Categories horizontal strip (ala referensi) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg text-white sm:text-xl">
                Kategori
              </h2>
              <span className="text-xs font-semibold text-slate-400">
                {filteredShops.length} warung tersedia
              </span>
            </div>

            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {SHOP_GROUPS.map((g) => {
                const active = g.key === shopGroup;
                return (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => setShopGroup(g.key)}
                    className="flex shrink-0 flex-col items-center gap-2 text-center transition-transform hover:-translate-y-0.5"
                  >
                    <span
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl border transition-colors ${
                        active
                          ? "border-[#38BDF8] bg-[#38BDF8] text-[#0B0F17]"
                          : "border-white/10 bg-[#13151C] text-slate-300 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      <GroupIcon group={g.key} />
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        active ? "text-[#7FE3FF]" : "text-slate-400"
                      }`}
                    >
                      {g.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bento Grid Warung: Gambar WARUNG di KIRI + Feather ke Solid Kanan */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredShops.map((shop) => {
              const isOfficial = Boolean(shop.isOfficial);
              return (
                <button
                  key={shop.id}
                  type="button"
                  onClick={() => {
                    setSelectedShop(shop);
                    setQuery("");
                  }}
                  className={`group relative flex min-h-[196px] w-full items-stretch overflow-hidden rounded-3xl border bg-[#13151C] text-left transition-transform duration-300 hover:-translate-y-0.5 ${
                    isOfficial
                      ? "official-sheen sm:col-span-2 lg:col-span-2"
                      : "border-white/10 hover:border-[#38BDF8]/40"
                  }`}
                >
                  {/* KIRI: Foto Warung + Feather ke Kanan (#13151C) */}
                  <div
                    className={`relative shrink-0 overflow-hidden ${
                      isOfficial ? "w-[44%] sm:w-[46%]" : "w-[42%]"
                    }`}
                  >
                    <Image
                      src={shop.imageUrl}
                      alt={shop.name}
                      fill
                      priority={isOfficial}
                      sizes={
                        isOfficial
                          ? "(max-width: 640px) 45vw, 380px"
                          : "(max-width: 640px) 42vw, 220px"
                      }
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(to left, #13151C 0%, rgba(19, 21, 28, 0.8) 28%, rgba(19, 21, 28, 0.18) 68%, transparent 100%)",
                      }}
                    />
                  </div>

                  {/* KANAN: Info Warung Solid */}
                  <div className="relative z-10 flex flex-1 flex-col justify-between p-4 sm:p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {shop.tag && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                              isOfficial
                                ? "bg-[#38BDF8] text-[#0B0F17]"
                                : "bg-white/[0.08] text-[#7FE3FF]"
                            }`}
                          >
                            {shop.tag}
                          </span>
                        )}
                      </div>
                      <h3
                        className={`font-display mt-2 text-white ${
                          isOfficial ? "text-xl sm:text-2xl" : "text-lg"
                        }`}
                      >
                        {shop.name}
                      </h3>
                      <p
                        className="mt-1.5 line-clamp-2 text-xs leading-relaxed sm:text-sm"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {shop.subtitle}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-mono text-[11px] font-bold">
                        <span className="text-[#38BDF8]">{shop.distance}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-300">{shop.eta}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-white">
                        Lihat Menu →
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        /* Mode Menu Warung Terpilih: Foto Makanan WebP di KIRI */
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const active = c.key === category;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategory(c.key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? "bg-[#38BDF8] text-[#0B0F17]"
                      : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {shopMenu.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#13151C] p-3"
                >
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#0B0C10]">
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="96px"
                      loading="lazy"
                      className="object-cover"
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate text-sm font-bold text-white">
                          {item.name}
                        </h3>
                        {item.badge && (
                          <span className="text-[10px] font-bold text-[#7FE3FF]">
                            · {item.badge}
                          </span>
                        )}
                      </div>
                      <p
                        className="mt-0.5 line-clamp-2 text-xs"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#38BDF8]">
                        {formatRupiah(item.price)}
                      </span>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, 1)}
                          className="rounded-full bg-[#CFE9FF] px-3.5 py-1.5 text-xs font-extrabold text-[#0B0F17] transition-transform hover:-translate-y-0.5"
                        >
                          + Tambah
                        </button>
                      ) : (
                        <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-1.5 py-1">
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
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#38BDF8] text-xs font-bold text-[#0B0F17]"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Keranjang & Checkout */}
      {totalQty > 0 && (
        <form
          onSubmit={handleOrder}
          className="space-y-4 rounded-3xl border border-[#38BDF8]/30 bg-[#13151C] p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg">
                Ringkasan Pesanan ({totalQty} item)
              </h2>
              <p className="text-xs text-slate-400">
                Antar ke: <span className="font-semibold text-white">{selectedStationName}</span>
              </p>
            </div>
            <span className="font-mono text-lg font-extrabold text-[#38BDF8]">
              {formatRupiah(totalIdr)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="text-[11px] font-bold text-slate-400">
                Nama Pemesan
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Nama kamu"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#38BDF8]"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">
                Kode Booking (Opsional)
              </label>
              <input
                type="text"
                value={selectedBookingCode}
                onChange={(e) =>
                  setDraftBookingCode(e.target.value.toUpperCase())
                }
                placeholder="Contoh: R9K4M7X2Q8"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 py-2 font-mono text-xs font-semibold text-white outline-none focus:border-[#38BDF8]"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400">
                Catatan
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Pedas / es sedikit"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#38BDF8]"
              />
            </div>
          </div>

          {feedback && (
            <p className="rounded-xl bg-[#38BDF8]/15 px-3 py-2 text-xs font-semibold text-[#7FE3FF]">
              {feedback}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#CFE9FF] py-3 text-sm font-extrabold text-[#0B0F17] transition-transform hover:-translate-y-0.5 disabled:opacity-50"
          >
            {submitting
              ? "Mengirim Pesanan..."
              : `Pesan Sekarang · ${formatRupiah(totalIdr)}`}
          </button>
        </form>
      )}

      {/* Riwayat Pesanan Makanan */}
      {orders.length > 0 && (
        <div className="space-y-2 border-t border-white/10 pt-4">
          <h2 className="font-display text-base">
            Pesanan Makanan Terbaru ({orders.length})
          </h2>
          <div className="divide-y divide-white/10">
            {orders.slice(0, 5).map((ord) => (
              <div
                key={ord.id}
                className="flex items-center justify-between py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-white">
                    {ord.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {ord.customer_name} · {ord.status}
                  </p>
                </div>
                <span className="font-mono font-bold text-[#38BDF8]">
                  {formatRupiah(ord.total_idr)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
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
