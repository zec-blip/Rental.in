"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import SplitText from "@/components/ui/SplitText";
import { TalFoodMascot } from "@/components/ui/TalFoodMascot";
import { FOOD_MENU, type FoodCategory } from "@/data/foodMenu";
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
  { key: "Semua", label: "Semua Menu" },
  { key: "Makanan", label: "Makanan" },
  { key: "Minuman", label: "Minuman" },
  { key: "Paket", label: "Paket Hemat" },
];

function TalFoodContent() {
  const searchParams = useSearchParams();
  const bookingParam = searchParams.get("booking")?.trim().toUpperCase() ?? "";

  const { stations, bookings, currentUser } = useVenue();

  const [category, setCategory] = useState<"Semua" | FoodCategory>("Semua");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [draftBookingCode, setDraftBookingCode] = useState<string | null>(null);
  const [draftStationId, setDraftStationId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftPhone, setDraftPhone] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [orders, setOrders] = useState<FoodOrderRecord[]>([]);

  // Active user bookings for quick linking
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
    draftPhone ??
    defaultBooking?.customer_phone ??
    currentUser?.phone ??
    "";

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/food-orders");
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok) {
        setOrders(data.orders ?? []);
      }
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/food-orders")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok) {
          setOrders(data.orders ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredMenu = useMemo(() => {
    if (category === "Semua") return FOOD_MENU;
    return FOOD_MENU.filter((m) => m.category === category);
  }, [category]);

  const cartItems = useMemo(() => {
    return FOOD_MENU.filter((m) => (cart[m.id] ?? 0) > 0).map((m) => ({
      item: m,
      qty: cart[m.id] ?? 0,
      subtotal: m.price * (cart[m.id] ?? 0),
    }));
  }, [cart]);

  const totalQty = cartItems.reduce((sum, c) => sum + c.qty, 0);
  const totalPrice = cartItems.reduce((sum, c) => sum + c.subtotal, 0);

  function updateQty(id: string, delta: number) {
    setCart((prev) => {
      const next = Math.max(0, Math.min(20, (prev[id] ?? 0) + delta));
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cartItems.length === 0) {
      setFeedback("Pilih minimal 1 menu terlebih dahulu.");
      return;
    }
    if (!customerName.trim()) {
      setFeedback("Isi nama pemesan agar staf mudah mengantar ke meja.");
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/food-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingCode: selectedBookingCode || undefined,
          stationId: selectedStationId || undefined,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim() || undefined,
          note: note.trim() || undefined,
          items: cartItems.map((c) => ({ id: c.item.id, qty: c.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback(data.error ?? "Gagal mengirim pesanan Tal.Food.");
        return;
      }
      setCart({});
      setNote("");
      setFeedback(
        "Pesanan Tal.Food masuk dapur! Staf akan mengantar langsung ke mejamu (bayar di kasir saat selesai)."
      );
      await loadOrders();
    } catch {
      setFeedback("Koneksi bermasalah saat mengirim pesanan.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Hero Header */}
      <div className="sticker-box flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-[#141925]">
            <TalFoodMascot size={36} />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE047]/35 bg-[#FDE047]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FDE047]">
              Tal.Food · Antar Langsung ke Meja
            </span>
            <SplitText
              text="Snack & Minuman Mabar"
              tag="h1"
              effect="rise"
              splitType="words"
              delay={40}
              duration={0.7}
              textAlign="left"
              className="font-display mt-1 text-2xl sm:text-3xl"
            />
          </div>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-slate-400">
          Pesan langsung dari meja tanpa jeda main. Pembayaran digabung ke
          kasir saat sesi selesai.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((c) => {
          const active = category === c.key;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              className="sticker-btn rounded-xl px-3.5 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: active ? "var(--kuning)" : "var(--paper)",
                color: active ? "#1D1A2F" : "var(--ink)",
              }}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {/* Menu Grid + Cart */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Menu List */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {filteredMenu.map((item) => {
            const qty = cart[item.id] ?? 0;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0F131C] p-4 transition-colors hover:border-white/20"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[10px] font-bold text-[#7FE3FF]">
                      {item.category}
                    </span>
                    {item.badge && (
                      <span className="rounded-full bg-[#FDE047]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#FDE047]">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display mt-2.5 text-base font-bold text-white">
                    {item.name}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <span className="font-mono text-sm font-extrabold text-[#CFE9FF]">
                    {formatRupiah(item.price)}
                  </span>

                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      className="rounded-full bg-[#CFE9FF] px-4 py-1.5 text-xs font-extrabold text-[#0B0F17] transition-transform hover:scale-[1.03]"
                    >
                      + Tambah
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white"
                      >
                        -
                      </button>
                      <span className="min-w-[1.25rem] text-center font-mono text-xs font-bold text-white">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-[#CFE9FF] text-xs font-bold text-[#0B0F17]"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Cart & Delivery Form */}
        <div className="space-y-4 lg:col-span-5">
          <form
            onSubmit={handleCheckout}
            className="rounded-3xl border border-white/10 bg-[#0F131C] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-lg font-bold text-white">
                Keranjang Meja
              </h2>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs font-bold text-[#CFE9FF]">
                {totalQty} item
              </span>
            </div>

            {cartItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Keranjang masih kosong. Pilih snack atau minuman di sebelah.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {cartItems.map(({ item, qty, subtotal }) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">
                        {item.name}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {qty}x {formatRupiah(item.price)}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#CFE9FF]">
                      {formatRupiah(subtotal)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-white/10 pt-3 text-sm font-extrabold">
                  <span className="text-white">Total Tagihan</span>
                  <span className="font-mono text-[#FDE047]">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>
              </div>
            )}

            <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
              {activeBookings.length > 0 && (
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-300">
                    Tautkan ke Tiket Aktif (Opsional)
                  </label>
                  <select
                    value={selectedBookingCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      setDraftBookingCode(code);
                      const found = bookings.find((b) => b.code === code);
                      if (found) setDraftStationId(found.station_id);
                    }}
                    className="w-full rounded-xl border border-white/10 bg-[#0B0E16] px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="">Pesan tanpa tautan tiket</option>
                    {activeBookings.map((b) => {
                      const st = stations.find((s) => s.id === b.station_id);
                      return (
                        <option key={b.id} value={b.code}>
                          {b.code} — {st?.name ?? b.station_id}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-300">
                  Antar ke Meja / Station
                </label>
                <select
                  value={selectedStationId}
                  onChange={(e) => setDraftStationId(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0B0E16] px-3 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="">Pilih meja atau ambil di kasir</option>
                  {stations
                    .filter((s) => s.is_active)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (Lt. {s.floor})
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Nama Pemesan *"
                  required
                  className="rounded-xl border border-white/10 bg-[#0B0E16] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setDraftPhone(e.target.value)}
                  placeholder="No. WA (opsional)"
                  className="rounded-xl border border-white/10 bg-[#0B0E16] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan dapur (misal: pedas sedang / es sedikit)"
                className="w-full rounded-xl border border-white/10 bg-[#0B0E16] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />

              {feedback && (
                <p className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-3 py-2 text-xs text-[#CFE9FF]">
                  {feedback}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || cartItems.length === 0}
                className="w-full rounded-full bg-[#FDE047] py-3 text-xs font-extrabold text-[#0B0F17] transition-transform hover:scale-[1.01] disabled:opacity-50"
              >
                {submitting
                  ? "Mengirim Pesanan..."
                  : `Pesan Sekarang (${formatRupiah(totalPrice)}) →`}
              </button>
            </div>
          </form>

          {/* Riwayat Pesanan Tal.Food */}
          {orders.length > 0 && (
            <div className="rounded-3xl border border-white/10 bg-[#0F131C] p-5">
              <h3 className="font-display text-base font-bold text-white">
                Pesanan Tal.Food Kamu
              </h3>
              <div className="mt-3 space-y-2.5">
                {orders.slice(0, 5).map((ord) => {
                  const st = stations.find((s) => s.id === ord.station_id);
                  return (
                    <div
                      key={ord.id}
                      className="rounded-xl border border-white/10 bg-[#141925] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">
                          {st?.name ?? "Ambil di Kasir"}
                          {ord.booking_code ? ` · ${ord.booking_code}` : ""}
                        </span>
                        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          {ord.status === "delivered"
                            ? "Diantar"
                            : ord.status === "preparing"
                              ? "Disiapkan"
                              : "Diterima Dapur"}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {ord.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                      </p>
                      <p className="mt-1 font-mono text-[11px] font-bold text-[#CFE9FF]">
                        {formatRupiah(ord.total_idr)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MakananPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-slate-400">
          Memuat menu Tal.Food...
        </div>
      }
    >
      <TalFoodContent />
    </Suspense>
  );
}

