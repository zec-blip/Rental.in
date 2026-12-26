"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatRupiah } from "@/lib/domain/codes";
import {
  FoodStatusSvg,
  STATUS_STEPS,
  type FoodOrderStatus,
} from "@/components/food/FoodStatusSvg";

interface ShopOrderItem {
  id: string;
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
  status?: string;
  created_at: string;
  shop_orders?: ShopOrder[] | null;
}

const isDev = process.env.NODE_ENV === "development";

function normalizeStatus(raw?: string): FoodOrderStatus {
  if (raw === "disiapkan" || raw === "preparing") return "disiapkan";
  if (raw === "diantar") return "diantar";
  if (raw === "sampai" || raw === "delivered") return "sampai";
  return "diterima";
}

export function TalFoodHistoryPanel() {
  const [orders, setOrders] = useState<StoredFoodOrder[]>([]);
  const [loading, setLoading] = useState(true);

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
    // Optimistic UI update
    setOrders((prev) =>
      prev.map((o) => {
        const key = o.order_id ?? o.code;
        if (key !== orderId) return o;
        const shops = Array.isArray(o.shop_orders) ? o.shop_orders : [];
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
          const shops = Array.isArray(o.shop_orders) ? o.shop_orders : [];
          return {
            ...o,
            shop_orders: shops.map((s) =>
              s.shopId === shopId ? { ...s, status: nextStatus } : s
            ),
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
      <div className="rounded-[20px] border border-[#232A38] bg-[#121722] px-6 py-12 text-center">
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

  return (
    <div className="space-y-5">
      {orders.map((order) => {
        const orderKey = order.order_id ?? order.code;
        const shopOrders: ShopOrder[] =
          Array.isArray(order.shop_orders) && order.shop_orders.length > 0
            ? order.shop_orders
            : [
                {
                  shopId: "default",
                  shopName: "Tal.Food",
                  eta: "10–15 mnt",
                  subtotalIdr: order.total_idr,
                  status: normalizeStatus(order.status),
                  items: [],
                },
              ];
        const isSimulated = order.payment_status === "awaiting_simulation";

        return (
          <div
            key={orderKey}
            className="overflow-hidden rounded-[20px] border border-[#232A38] bg-[#121722]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
              <div>
                <p className="font-mono text-xs font-extrabold text-[#38BDF8]">
                  {orderKey}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Booking: <span className="font-mono font-bold text-white">{order.booking_code ?? "—"}</span>
                  {" · "}
                  {order.payment_group ?? "Kasir"}
                  {isSimulated && (
                    <span className="ml-1.5 rounded-full bg-[#FFD60A]/20 px-2 py-0.5 text-[10px] font-extrabold text-[#FFD60A]">
                      SIMULASI · Menunggu
                    </span>
                  )}
                </p>
              </div>
              <p className="font-mono text-sm font-extrabold text-white">
                {formatRupiah(order.total_idr)}
              </p>
            </div>

            <div className="divide-y divide-white/10">
              {shopOrders.map((shop) => {
                const st = normalizeStatus(shop.status);
                const stepIdx = STATUS_STEPS.findIndex((s) => s.key === st);
                const progressPct = ((stepIdx + 1) / STATUS_STEPS.length) * 100;

                return (
                  <div key={shop.shopId} className="space-y-4 p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        <div className="shrink-0 rounded-2xl border border-[#232A38] bg-[#0B0F17] p-2">
                          <FoodStatusSvg status={st} />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-extrabold text-white">
                            {shop.shopName}
                          </h3>
                          <p className="mt-0.5 text-xs font-bold text-[#FFD60A]">
                            {STATUS_STEPS[stepIdx]?.label} · Estimasi {shop.eta}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {STATUS_STEPS[stepIdx]?.desc}
                          </p>
                        </div>
                      </div>
                      <p className="font-mono text-xs font-bold text-slate-300">
                        Subtotal {formatRupiah(shop.subtotalIdr)}
                      </p>
                    </div>

                    {/* Garis progres 4 tahap */}
                    <div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full transition-transform duration-500 origin-left"
                          style={{
                            width: "100%",
                            transform: `scaleX(${progressPct / 100})`,
                            background: "linear-gradient(90deg, #38BDF8 0%, #FFD60A 100%)",
                          }}
                        />
                      </div>
                      <div className="mt-2 grid grid-cols-4 gap-1 text-[10px] font-bold">
                        {STATUS_STEPS.map((s, idx) => (
                          <span
                            key={s.key}
                            className={
                              idx <= stepIdx ? "text-[#FFD60A]" : "text-slate-500"
                            }
                          >
                            {s.label}
                          </span>
                        ))}
                      </div>
                    </div>

                    {shop.items.length > 0 && (
                      <ul className="space-y-1 text-xs text-slate-300">
                        {shop.items.map((it) => (
                          <li key={it.id} className="flex justify-between gap-2">
                            <span>
                              {it.qty}× {it.name}
                              {it.note ? (
                                <span className="ml-1 text-slate-500">({it.note})</span>
                              ) : null}
                            </span>
                            <span className="font-mono text-slate-400">
                              {formatRupiah(it.price * it.qty)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Mode Admin (demo) — HANYA muncul saat development */}
                    {isDev && (
                      <div className="rounded-xl border border-dashed border-[#38BDF8]/40 bg-[#0B0F17]/70 p-3">
                        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
                          Mode Admin (demo) · Dev Only
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {STATUS_STEPS.map((s) => (
                            <button
                              key={s.key}
                              type="button"
                              onClick={() =>
                                handleSetStatus(orderKey, shop.shopId, s.key)
                              }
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
            </div>
          </div>
        );
      })}
    </div>
  );
}
