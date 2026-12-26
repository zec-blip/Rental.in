"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FOOD_SHOPS } from "@/data/foodMenu";
import { formatRupiah } from "@/lib/domain/codes";
import {
  FoodStatusSvg,
  STATUS_STEPS,
  type FoodOrderStatus,
} from "@/components/food/FoodStatusSvg";

interface ShopOrderItem {
  id: string;
  shopId?: string;
  name: string;
  price: number;
  qty: number;
  note?: string | null;
}

interface ShopOrder {
  shopId: string;
  shopName: string;
  eta: string;
  note?: string | null;
  subtotalIdr: number;
  status: FoodOrderStatus;
  updatedAt?: string;
  items: ShopOrderItem[];
}

interface StoredFoodOrder {
  id?: string;
  code: string;
  order_id?: string | null;
  booking_code?: string | null;
  total_idr: number;
  payment_method?: string | null;
  payment_group?: string | null;
  payment_status?: string | null;
  note?: string | null;
  status?: string;
  created_at: string;
  items?: ShopOrderItem[];
  shop_orders?: ShopOrder[] | null;
}

const isDev = process.env.NODE_ENV === "development";

function normalizeStatus(raw?: string): FoodOrderStatus {
  if (raw === "disiapkan" || raw === "preparing") return "disiapkan";
  if (raw === "diantar") return "diantar";
  if (raw === "sampai" || raw === "delivered") return "sampai";
  return "diterima";
}

function extractBookingCode(order: StoredFoodOrder): string {
  if (order.booking_code && order.booking_code.trim()) return order.booking_code.trim();
  const m = order.note?.match(/Booking:\s*([A-Z0-9-]+)/i);
  if (m?.[1]) return m[1].toUpperCase();
  return "—";
}

function resolveShopOrders(order: StoredFoodOrder): ShopOrder[] {
  if (Array.isArray(order.shop_orders) && order.shop_orders.length > 0) {
    return order.shop_orders;
  }
  const shopMap = new Map(FOOD_SHOPS.map((s) => [s.id, s]));
  const items = Array.isArray(order.items) ? order.items : [];
  if (items.length > 0) {
    const grouped = new Map<string, ShopOrder>();
    for (const it of items) {
      const sid = it.shopId ?? "official-rentalin";
      const shop = shopMap.get(sid);
      const existing = grouped.get(sid);
      if (existing) {
        existing.items.push(it);
        existing.subtotalIdr += it.price * it.qty;
      } else {
        grouped.set(sid, {
          shopId: sid,
          shopName: shop?.name ?? "Official Rental.in",
          eta: shop?.eta ?? "10–15 mnt",
          subtotalIdr: it.price * it.qty,
          status: normalizeStatus(order.status),
          items: [it],
        });
      }
    }
    return Array.from(grouped.values());
  }
  return [
    {
      shopId: "official-rentalin",
      shopName: "Official Rental.in",
      eta: "10–15 mnt",
      subtotalIdr: order.total_idr,
      status: normalizeStatus(order.status),
      items: [],
    },
  ];
}

export function TalFoodHistoryPanel({
  initialOrderId = "",
}: {
  initialOrderId?: string;
}) {
  const [orders, setOrders] = useState<StoredFoodOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState<string | null>(initialOrderId || null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/food-orders", { cache: "no-store" });
        if (res.ok && !cancelled) {
          const json = await res.json();
          const serverOrders = Array.isArray(json?.orders) ? (json.orders as StoredFoodOrder[]) : [];
          if (serverOrders.length > 0) {
            setOrders(serverOrders);
            setLoading(false);
            return;
          }
        }
      } catch {
        // Fallback to localStorage demo records
      }
      if (cancelled) return;
      try {
        const raw = localStorage.getItem("talfood_demo_orders");
        if (raw) setOrders(JSON.parse(raw) as StoredFoodOrder[]);
      } catch {
        setOrders([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSetStatus = async (orderId: string, shopId: string, nextStatus: FoodOrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => {
        const key = o.order_id ?? o.code;
        if (key !== orderId) return o;
        const shops = resolveShopOrders(o);
        const updatedShops = shops.map((s) =>
          s.shopId === shopId ? { ...s, status: nextStatus } : s
        );
        return { ...o, shop_orders: updatedShops, status: nextStatus };
      })
    );

    try {
      await fetch("/api/food-orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, shopId, status: nextStatus }),
      });
    } catch {
      // ignore in demo mode
    }

    try {
      const raw = localStorage.getItem("talfood_demo_orders");
      if (raw) {
        const list = JSON.parse(raw) as StoredFoodOrder[];
        const nextList = list.map((o) => {
          const key = o.order_id ?? o.code;
          if (key !== orderId) return o;
          const shops = resolveShopOrders(o);
          return {
            ...o,
            shop_orders: shops.map((s) =>
              s.shopId === shopId ? { ...s, status: nextStatus } : s
            ),
            status: nextStatus,
          };
        });
        localStorage.setItem("talfood_demo_orders", JSON.stringify(nextList));
      }
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-400">
        Memuat pesanan Tal.Food...
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-slate-300">Belum ada pesanan Tal.Food.</p>
        <Link
          href="/makanan"
          className="mt-4 inline-block rounded-full bg-[#CFE8FF] px-6 py-2.5 text-xs font-extrabold text-[#0B0F17]"
        >
          Pesan Makanan Sekarang
        </Link>
      </div>
    );
  }

  const activeOrder = selectedKey
    ? orders.find((o) => (o.order_id ?? o.code) === selectedKey) ?? null
    : null;

  return (
    <AnimatePresence mode="wait">
      {activeOrder ? (
        <motion.div
          key={`detail-${activeOrder.order_id ?? activeOrder.code}`}
          initial={{ opacity: 0, x: 36 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 36 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
          <button
            type="button"
            onClick={() => setSelectedKey(null)}
            className="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold text-[#38BDF8] hover:text-[#CFE8FF]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Kembali ke Daftar Pesanan
          </button>

          {resolveShopOrders(activeOrder).map((shop) => {
            const st = normalizeStatus(shop.status);
            const stepIdx = STATUS_STEPS.findIndex((s) => s.key === st);
            const progressPct = ((stepIdx + 1) / STATUS_STEPS.length) * 100;
            const orderKey = activeOrder.order_id ?? activeOrder.code;

            return (
              <div key={shop.shopId} className="space-y-5 border-b border-white/10 pb-8 last:border-b-0">
                {/* Animasi besar di tengah tanpa outline/border, tepi feathered menyatu */}
                <FoodStatusSvg status={st} hero={true} />

                <div className="space-y-1 text-center">
                  <h2 className="font-display text-2xl font-extrabold text-white">
                    {STATUS_STEPS[stepIdx]?.label}
                  </h2>
                  <p className="text-xs font-bold text-[#FFD60A]">
                    {shop.shopName} · Estimasi {shop.eta}
                  </p>
                  <p className="text-xs text-slate-300">
                    {STATUS_STEPS[stepIdx]?.desc}
                  </p>
                </div>

                {/* Garis progres */}
                <div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full origin-left rounded-full transition-transform duration-500"
                      style={{
                        width: "100%",
                        transform: `scaleX(${progressPct / 100})`,
                        background: "linear-gradient(90deg, #38BDF8 0%, #FFD60A 100%)",
                      }}
                    />
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-1 text-center text-[10px] font-bold">
                    {STATUS_STEPS.map((s, idx) => (
                      <span key={s.key} className={idx <= stepIdx ? "text-[#FFD60A]" : "text-slate-500"}>
                        {s.label}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Rincian pesanan */}
                <div className="space-y-2 border-t border-white/10 pt-4 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Warung</span>
                    <span className="font-bold text-white">{shop.shopName}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Order ID</span>
                    <span className="font-mono font-bold text-[#38BDF8]">{orderKey}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Kode Booking</span>
                    <span className="font-mono font-bold text-white">{extractBookingCode(activeOrder)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Pembayaran</span>
                    <span className="font-bold text-white">
                      {activeOrder.payment_group ?? "Pembayaran"} ·{" "}
                      <span className="text-[#FFD60A]">
                        {activeOrder.payment_status === "paid" ? "Lunas" : "Menunggu pembayaran"}
                      </span>
                    </span>
                  </div>
                  {shop.items.length > 0 && (
                    <div className="space-y-1.5 border-t border-white/10 pt-3">
                      {shop.items.map((it) => (
                        <div key={it.id} className="flex justify-between gap-2 text-slate-200">
                          <span>
                            {it.qty}× {it.name}
                            {it.note ? <span className="ml-1 text-slate-500">({it.note})</span> : null}
                          </span>
                          <span className="font-mono">{formatRupiah(it.price * it.qty)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex justify-between border-t border-white/10 pt-2.5 text-sm font-extrabold">
                    <span className="text-slate-200">Total</span>
                    <span className="font-mono text-[#FFD60A]">{formatRupiah(shop.subtotalIdr)}</span>
                  </div>
                </div>

                {/* Mode Admin (demo) dipindah ke paling bawah detail, HANYA saat development */}
                {isDev && (
                  <div className="pt-2">
                    <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Mode Admin (demo) · Dev Only
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {STATUS_STEPS.map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => handleSetStatus(orderKey, shop.shopId, s.key)}
                          className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                            st === s.key
                              ? "bg-[#FFD60A] text-[#0B0F17]"
                              : "bg-white/10 text-slate-200 hover:bg-white/20"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </motion.div>
      ) : (
        /* Daftar pesanan bergaya sama seperti Riwayat Pesanan Rental.in (tanpa card, divide-y) */
        <motion.div
          key="list-view"
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.22 }}
          className="divide-y divide-white/10"
        >
          {orders.map((order) => {
            const orderKey = order.order_id ?? order.code;
            const bookingCode = extractBookingCode(order);
            const shops = resolveShopOrders(order);
            const title = shops.map((s) => s.shopName).join(" + ");
            const mainStatus = normalizeStatus(shops[0]?.status);
            const statusLabel =
              STATUS_STEPS.find((s) => s.key === mainStatus)?.label ?? "Diterima";

            return (
              <button
                key={orderKey}
                type="button"
                onClick={() => setSelectedKey(orderKey)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left transition-colors hover:bg-white/[0.03]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display truncate text-base font-extrabold text-white">
                      {title}
                    </h3>
                    <span className="rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#38BDF8]">
                      {statusLabel}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    {orderKey} · Booking: <span className="font-bold text-white">{bookingCode}</span>
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-sm font-extrabold text-[#FFD60A]">
                    {formatRupiah(order.total_idr)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-bold text-[#38BDF8]">
                    Lihat Detail →
                  </p>
                </div>
              </button>
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
