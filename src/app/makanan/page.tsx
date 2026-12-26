"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { TalFoodMascot } from "@/components/ui/TalFoodMascot";
import {
  FOOD_MENU,
  FOOD_SHOPS,
  type FoodCategory,
  type FoodShop,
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

function TalFoodContent() {
  const searchParams = useSearchParams();
  const bookingParam = searchParams.get("booking")?.trim().toUpperCase() ?? "";

  const { stations, bookings, currentUser } = useVenue();

  const [selectedShop, setSelectedShop] = useState<FoodShop | null>(null);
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
        (
          json: { ok?: boolean; orders?: FoodOrderRecord[] } | null
        ) => {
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

  const shopMenu = useMemo(() => {
    if (!selectedShop) return [];
    const byShop = FOOD_MENU.filter((m) => m.shopId === selectedShop.id);
    return category === "Semua"
      ? byShop
      : byShop.filter((m) => m.category === category);
  }, [selectedShop, category]);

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

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header ringkas tanpa badge berlebihan */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <TalFoodMascot size={46} className="shrink-0" />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl">
              {selectedShop ? selectedShop.name : "Pilih Warung & Kantin"}
            </h1>
            <p className="text-xs sm:text-sm" style={{ color: "var(--ink-muted)" }}>
              {selectedShop
                ? `${selectedShop.distance} · Estimasi ${selectedShop.eta}`
                : "Pesan langsung dari meja, bayar digabung ke kasir saat sesi selesai."}
            </p>
          </div>
        </div>
        {selectedShop && (
          <button
            type="button"
            onClick={() => {
              setSelectedShop(null);
              setCategory("Semua");
            }}
            className="shrink-0 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-bold text-slate-200 transition-colors hover:bg-white/[0.08]"
          >
            ← Semua Warung
          </button>
        )}
      </div>

      {/* Mode 1: Daftar Warung (6 toko dengan jarak & gambar kanan ber-feather) */}
      {!selectedShop ? (
        <div className="space-y-3.5">
          {FOOD_SHOPS.map((shop) => (
            <button
              key={shop.id}
              type="button"
              onClick={() => setSelectedShop(shop)}
              className="group relative flex w-full items-stretch overflow-hidden rounded-2xl border border-white/10 bg-[#13151C] text-left transition-colors hover:border-[#38BDF8]/45"
            >
              {/* Kiri: Info Warung */}
              <div className="relative z-10 flex flex-1 flex-col justify-between gap-2 p-4 sm:p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-base text-white sm:text-lg">
                      {shop.name}
                    </h2>
                    {shop.tag && (
                      <span className="rounded-full bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] font-bold text-[#7FE3FF]">
                        {shop.tag}
                      </span>
                    )}
                  </div>
                  <p
                    className="mt-1 line-clamp-2 text-xs leading-relaxed"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {shop.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-3 font-mono text-[11px] font-semibold text-slate-300">
                  <span className="text-[#38BDF8]">{shop.distance}</span>
                  <span className="text-slate-600">•</span>
                  <span>{shop.eta}</span>
                </div>
              </div>

              {/* Kanan: Gambar Warung + Feather Gradient ke Solid #13151C */}
              <div className="relative w-32 shrink-0 overflow-hidden sm:w-44">
                <Image
                  src={shop.imageUrl}
                  alt={shop.name}
                  fill
                  sizes="(max-width: 640px) 128px, 176px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to right, #13151C 0%, rgba(19, 21, 28, 0.78) 32%, rgba(19, 21, 28, 0.15) 72%, transparent 100%)",
                  }}
                />
              </div>
            </button>
          ))}
        </div>
      ) : (
        /* Mode 2: Menu dari Warung Terpilih (list bersih tanpa card berlebihan) */
        <div className="space-y-4">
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

          <div className="divide-y divide-white/10 border-y border-white/10">
            {shopMenu.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-white">
                        {item.name}
                      </h3>
                      {item.badge && (
                        <span className="text-[10px] font-bold text-[#7FE3FF]">
                          · {item.badge}
                        </span>
                      )}
                    </div>
                    <p
                      className="mt-0.5 text-xs"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      {item.description}
                    </p>
                    <p className="font-mono mt-1 text-xs font-extrabold text-[#38BDF8]">
                      {formatRupiah(item.price)}
                    </p>
                  </div>

                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      className="shrink-0 rounded-full bg-[#CFE9FF] px-4 py-1.5 text-xs font-extrabold text-[#0B0F17] transition-transform hover:-translate-y-0.5"
                    >
                      + Tambah
                    </button>
                  ) : (
                    <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white"
                      >
                        −
                      </button>
                      <span className="font-mono min-w-5 text-center text-xs font-extrabold text-white">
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
              );
            })}
          </div>
        </div>
      )}

      {/* Keranjang & Checkout */}
      {totalQty > 0 && (
        <form
          onSubmit={handleOrder}
          className="space-y-4 rounded-2xl border border-[#38BDF8]/30 bg-[#13151C] p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg">
              Ringkasan Pesanan ({totalQty} item)
            </h2>
            <span className="font-mono text-base font-extrabold text-[#38BDF8]">
              {formatRupiah(totalIdr)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-slate-400">
                Meja Tujuan
              </label>
              <select
                value={selectedStationId}
                onChange={(e) => setDraftStationId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#38BDF8]"
              >
                <option value="">Pilih Meja (Opsional)</option>
                {stations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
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
                Catatan (Pedas / Es Sedikit)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Opsional"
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
