"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatRupiah } from "@/lib/domain/codes";
import { getDateJkt, formatTimeJkt } from "@/lib/admin/normalize";

export interface ReportBooking {
  id: string;
  code: string;
  station_name?: string;
  customer_name: string;
  start_at: string;
  end_at: string;
  start_ms: number;
  end_ms: number;
  status: string;
  payment_status: string;
  payment_method?: string;
  payment_provider?: string;
  amount_idr: number;
  created_at?: string;
}

export interface ReportFoodOrder {
  id: string;
  code: string;
  station_name?: string;
  customer_name?: string;
  total_idr: number;
  status: string;
  payment_status?: string;
  payment_label?: string;
  created_at: string;
  shop_orders?: {
    shopId: string;
    shopName: string;
    items?: { name?: string; qty?: number; price?: number }[];
  }[];
}

type RangeKey = "today" | "7d" | "30d" | "custom";

const DONUT_COLORS = ["#38BDF8", "#FFD60A", "#34D399", "#F87171", "#A78BFA", "#8B93A3"];
const DAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const HOURS_OPEN = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const ms = Date.parse(`${dateKey}T12:00:00+07:00`) + deltaDays * 86400000;
  return getDateJkt(ms);
}

function deltaLabel(cur: number, prev: number): string {
  if (prev === 0 && cur === 0) return "0%";
  if (prev === 0) return "+100%";
  const pct = Math.round(((cur - prev) / prev) * 100);
  return `${pct >= 0 ? "+" : ""}${pct}%`;
}

export function AdminReportView({
  bookings,
  foodOrders,
  todayJkt,
}: {
  bookings: ReportBooking[];
  foodOrders: ReportFoodOrder[];
  todayJkt: string;
}) {
  const [fallbackToday, setFallbackToday] = useState<string>("2026-01-01");
  useEffect(() => {
    setFallbackToday(getDateJkt(Date.now()));
  }, []);
  const activeToday = todayJkt || fallbackToday;
  const [range, setRange] = useState<RangeKey>("7d");
  const [customStart, setCustomStart] = useState(shiftDateKey(activeToday, -6));
  const [customEnd, setCustomEnd] = useState(activeToday);
  const [txQuery, setTxQuery] = useState("");
  const [txType, setTxType] = useState<"all" | "ps" | "food">("all");

  const { startKey, endKey, prevStartKey, prevEndKey } = useMemo(() => {
    if (range === "today") {
      const y = shiftDateKey(activeToday, -1);
      return { startKey: activeToday, endKey: activeToday, prevStartKey: y, prevEndKey: y };
    }
    if (range === "7d") {
      return {
        startKey: shiftDateKey(activeToday, -6),
        endKey: activeToday,
        prevStartKey: shiftDateKey(activeToday, -13),
        prevEndKey: shiftDateKey(activeToday, -7),
      };
    }
    if (range === "30d") {
      return {
        startKey: shiftDateKey(activeToday, -29),
        endKey: activeToday,
        prevStartKey: shiftDateKey(activeToday, -59),
        prevEndKey: shiftDateKey(activeToday, -30),
      };
    }
    const s = customStart <= customEnd ? customStart : customEnd;
    const e = customStart <= customEnd ? customEnd : customStart;
    const days = Math.max(
      1,
      Math.round((Date.parse(`${e}T12:00:00+07:00`) - Date.parse(`${s}T12:00:00+07:00`)) / 86400000) + 1
    );
    return {
      startKey: s,
      endKey: e,
      prevStartKey: shiftDateKey(s, -days),
      prevEndKey: shiftDateKey(s, -1),
    };
  }, [range, activeToday, customStart, customEnd]);

  const inRange = (iso: string | undefined, a: string, b: string) => {
    if (!iso) return false;
    const dk = getDateJkt(iso);
    return dk >= a && dk <= b;
  };

  const curBookings = useMemo(
    () => bookings.filter((b) => inRange(b.start_at || b.created_at, startKey, endKey)),
    [bookings, startKey, endKey]
  );
  const prevBookings = useMemo(
    () => bookings.filter((b) => inRange(b.start_at || b.created_at, prevStartKey, prevEndKey)),
    [bookings, prevStartKey, prevEndKey]
  );
  const curFood = useMemo(
    () => foodOrders.filter((f) => inRange(f.created_at, startKey, endKey)),
    [foodOrders, startKey, endKey]
  );
  const prevFood = useMemo(
    () => foodOrders.filter((f) => inRange(f.created_at, prevStartKey, prevEndKey)),
    [foodOrders, prevStartKey, prevEndKey]
  );

  // Only PAID counts as revenue!
  const psRev = curBookings
    .filter((b) => b.payment_status === "paid")
    .reduce((s, b) => s + b.amount_idr, 0);
  const foodRev = curFood
    .filter((f) => f.payment_status === "paid")
    .reduce((s, f) => s + f.total_idr, 0);
  const totalRev = psRev + foodRev;

  const prevPsRev = prevBookings
    .filter((b) => b.payment_status === "paid")
    .reduce((s, b) => s + b.amount_idr, 0);
  const prevFoodRev = prevFood
    .filter((f) => f.payment_status === "paid")
    .reduce((s, f) => s + f.total_idr, 0);
  const prevTotalRev = prevPsRev + prevFoodRev;

  const unpaidTotal =
    curBookings
      .filter((b) => b.payment_status !== "paid" && b.status !== "cancelled")
      .reduce((s, b) => s + b.amount_idr, 0) +
    curFood
      .filter((f) => f.payment_status !== "paid" && f.status !== "cancelled")
      .reduce((s, f) => s + f.total_idr, 0);

  const paidTxCount =
    curBookings.filter((b) => b.payment_status === "paid").length +
    curFood.filter((f) => f.payment_status === "paid").length;
  const avgTx = paidTxCount > 0 ? Math.round(totalRev / paidTxCount) : 0;

  // Area chart series (hourly for today, daily otherwise)
  const chartData = useMemo(() => {
    if (range === "today") {
      return HOURS_OPEN.map((h) => {
        const label = `${String(h).padStart(2, "0")}.00`;
        const ps = curBookings
          .filter((b) => b.payment_status === "paid" && b.start_at)
          .filter((b) => Number(formatTimeJkt(b.start_at).slice(0, 2)) === h)
          .reduce((s, b) => s + b.amount_idr, 0);
        const food = curFood
          .filter((f) => f.payment_status === "paid")
          .filter((f) => Number(formatTimeJkt(f.created_at).slice(0, 2)) === h)
          .reduce((s, f) => s + f.total_idr, 0);
        return { label, PS: ps, Food: food };
      });
    }
    const days: string[] = [];
    let cur = startKey;
    let guard = 0;
    while (cur <= endKey && guard < 62) {
      days.push(cur);
      cur = shiftDateKey(cur, 1);
      guard += 1;
    }
    return days.map((dk) => {
      const ps = curBookings
        .filter((b) => b.payment_status === "paid" && getDateJkt(b.start_at || b.created_at) === dk)
        .reduce((s, b) => s + b.amount_idr, 0);
      const food = curFood
        .filter((f) => f.payment_status === "paid" && getDateJkt(f.created_at) === dk)
        .reduce((s, f) => s + f.total_idr, 0);
      return { label: dk.slice(5), PS: ps, Food: food };
    });
  }, [range, startKey, endKey, curBookings, curFood]);

  // Busy hours heatmap (day x hour)
  const heatmap = useMemo(() => {
    const grid = Array.from({ length: 7 }, () => Array.from({ length: HOURS_OPEN.length }, () => 0));
    let maxVal = 1;
    for (const b of curBookings) {
      if (!b.start_at || b.status === "cancelled") continue;
      const d = new Date(b.start_at);
      const dow = new Date(d.toLocaleString("en-US", { timeZone: "Asia/Jakarta" })).getDay();
      const hour = Number(formatTimeJkt(b.start_at).slice(0, 2));
      const hIdx = HOURS_OPEN.indexOf(hour);
      if (hIdx >= 0) {
        grid[dow][hIdx] += 1;
        if (grid[dow][hIdx] > maxVal) maxVal = grid[dow][hIdx];
      }
    }
    return { grid, maxVal };
  }, [curBookings]);

  // Donuts
  const methodDonut = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of curBookings) {
      if (b.payment_status !== "paid") continue;
      const k = String(b.payment_method || "tunai").toUpperCase();
      map.set(k, (map.get(k) ?? 0) + b.amount_idr);
    }
    for (const f of curFood) {
      if (f.payment_status !== "paid") continue;
      const k = String(f.payment_label || "Tunai").toUpperCase();
      map.set(k, (map.get(k) ?? 0) + f.total_idr);
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [curBookings, curFood]);

  const statusDonut = useMemo(() => {
    const counts = { Selesai: 0, Aktif: 0, Batal: 0, "Tidak datang": 0 };
    for (const b of curBookings) {
      if (b.status === "done") counts.Selesai += 1;
      else if (b.status === "cancelled") counts.Batal += 1;
      else if (b.status === "no_show") counts["Tidak datang"] += 1;
      else counts.Aktif += 1;
    }
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }));
  }, [curBookings]);

  // Horizontal bar rankings
  const topStations = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of curBookings) {
      if (b.status === "cancelled") continue;
      const name = b.station_name || "Meja";
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [curBookings]);

  const topMenus = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of curFood) {
      for (const s of f.shop_orders ?? []) {
        for (const it of s.items ?? []) {
          const n = it.name || "Menu";
          map.set(n, (map.get(n) ?? 0) + (Number(it.qty) || 1));
        }
      }
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [curFood]);

  const txRows = useMemo(() => {
    const all = [
      ...curBookings.map((b) => ({
        id: `ps-${b.id}`,
        type: "ps" as const,
        code: b.code,
        name: b.customer_name,
        meta: b.station_name || "Meja",
        date: getDateJkt(b.start_at || b.created_at),
        paid: b.payment_status === "paid",
        demo: b.payment_provider === "demo_auto",
        amount: b.amount_idr,
      })),
      ...curFood.map((f) => ({
        id: `food-${f.id}`,
        type: "food" as const,
        code: f.code,
        name: f.customer_name || "Tamu",
        meta: f.station_name || "Tal.Food",
        date: getDateJkt(f.created_at),
        paid: f.payment_status === "paid",
        demo: false,
        amount: f.total_idr,
      })),
    ];
    const q = txQuery.trim().toLowerCase();
    return all.filter((r) => {
      if (txType !== "all" && r.type !== txType) return false;
      if (q && !`${r.code} ${r.name} ${r.meta}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [curBookings, curFood, txQuery, txType]);

  const handleExportCsv = () => {
    const rows = [
      ["Tipe", "Kode", "Tanggal", "Pelanggan", "Meja", "Bayar", "Demo", "Total IDR"],
      ...txRows.map((r) => [
        r.type === "ps" ? "PS" : "Tal.Food",
        r.code,
        r.date,
        r.name,
        r.meta,
        r.paid ? "LUNAS" : "BELUM BAYAR",
        r.demo ? "YA" : "TIDAK",
        String(r.amount),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-${startKey}_${endKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasRevenueData = chartData.some((d) => d.PS > 0 || d.Food > 0);

  return (
    <div className="space-y-8">
      {/* Header + Range Selector + CSV */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232A38] pb-4">
        <h1 className="font-display text-[28px] font-bold text-white">Laporan</h1>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["today", "Hari ini"],
              ["7d", "7 hari"],
              ["30d", "30 hari"],
              ["custom", "Pilih tanggal"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setRange(k)}
              className={`h-9 cursor-pointer rounded-full px-4 text-xs font-bold transition-colors ${
                range === k
                  ? "bg-[#CFE8FF] text-[#0B0F17]"
                  : "text-[#8B93A3] hover:text-white"
              }`}
            >
              {lbl}
            </button>
          ))}
          {range === "custom" && (
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-9 rounded-lg bg-[#121722] px-2 text-white outline-none"
              />
              <span className="text-[#8B93A3]">–</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-9 rounded-lg bg-[#121722] px-2 text-white outline-none"
              />
            </div>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 cursor-pointer rounded-full bg-[#FFD60A] px-4 text-xs font-extrabold text-[#0B0F17]"
          >
            Unduh CSV
          </button>
        </div>
      </div>

      {/* Single-row KPI strip (ZERO cards, ZERO borders, generous spacing, zero overlap) */}
      <div className="flex flex-wrap items-end gap-x-10 gap-y-5">
        <div className="min-w-0">
          <p className="text-xs text-[#8B93A3]">Total Pendapatan (Lunas)</p>
          <p className="mt-1 whitespace-nowrap font-mono text-3xl font-bold text-white">{formatRupiah(totalRev)}</p>
          <p className="mt-0.5 whitespace-nowrap text-[11px] text-[#34D399]">{deltaLabel(totalRev, prevTotalRev)} vs periode lalu</p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-[#8B93A3]">PS</p>
          <p className="mt-1 whitespace-nowrap font-mono text-lg font-bold text-[#38BDF8]">{formatRupiah(psRev)}</p>
          <p className="mt-0.5 whitespace-nowrap text-[11px] text-[#8B93A3]">{deltaLabel(psRev, prevPsRev)}</p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-[#8B93A3]">Tal.Food</p>
          <p className="mt-1 whitespace-nowrap font-mono text-lg font-bold text-[#FFD60A]">{formatRupiah(foodRev)}</p>
          <p className="mt-0.5 whitespace-nowrap text-[11px] text-[#8B93A3]">{deltaLabel(foodRev, prevFoodRev)}</p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-[#8B93A3]">Booking</p>
          <p className="mt-1 whitespace-nowrap font-mono text-lg font-bold text-white">{curBookings.length}</p>
          <p className="mt-0.5 whitespace-nowrap text-[11px] text-[#8B93A3]">{deltaLabel(curBookings.length, prevBookings.length)}</p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-[#8B93A3]">Rata-rata / Tx</p>
          <p className="mt-1 whitespace-nowrap font-mono text-lg font-bold text-white">{formatRupiah(avgTx)}</p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-[#8B93A3]">Belum dibayar</p>
          <p className="mt-1 whitespace-nowrap font-mono text-lg font-bold text-[#F87171]">{formatRupiah(unpaidTotal)}</p>
        </div>
      </div>

      {/* Main 320px Area Chart */}
      <section className="border-t border-[#232A38] pt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-white">Pendapatan PS vs Tal.Food</h2>
          <div className="flex items-center gap-4 text-xs text-[#8B93A3]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8]" /> PS
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#FFD60A]" /> Tal.Food
            </span>
          </div>
        </div>
        <div className="relative h-[320px] w-full">
          {!hasRevenueData && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-sm font-medium text-[#8B93A3]">
              Belum ada transaksi lunas pada periode ini
            </div>
          )}
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <XAxis dataKey="label" stroke="#8B93A3" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis
                stroke="#8B93A3"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
              />
              <Tooltip
                contentStyle={{ backgroundColor: "#121722", border: "1px solid #232A38", borderRadius: 12, fontSize: 12 }}
                formatter={(val) => formatRupiah(Number(val) || 0)}
              />
              <Area type="monotone" dataKey="PS" stroke="#38BDF8" strokeWidth={2} fill="#38BDF8" fillOpacity={0.14} />
              <Area type="monotone" dataKey="Food" stroke="#FFD60A" strokeWidth={2} fill="#FFD60A" fillOpacity={0.12} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Heatmap Jam Ramai */}
      <section className="border-t border-[#232A38] pt-6">
        <h2 className="mb-4 text-[18px] font-bold text-white">Jam Ramai</h2>
        <div className="overflow-x-auto">
          <div className="min-w-[620px] space-y-1">
            <div className="grid grid-cols-[44px_repeat(14,minmax(0,1fr))] gap-1 text-center font-mono text-[10px] text-[#8B93A3]">
              <span />
              {HOURS_OPEN.map((h) => (
                <span key={h}>{h}</span>
              ))}
            </div>
            {DAYS_ID.map((day, dIdx) => (
              <div key={day} className="grid grid-cols-[44px_repeat(14,minmax(0,1fr))] items-center gap-1">
                <span className="text-[11px] font-semibold text-[#8B93A3]">{day}</span>
                {HOURS_OPEN.map((h, hIdx) => {
                  const val = heatmap.grid[dIdx][hIdx];
                  const alpha = val === 0 ? 0.05 : 0.2 + (val / heatmap.maxVal) * 0.75;
                  return (
                    <span
                      key={h}
                      title={`${day} ${h}.00: ${val} booking`}
                      className="h-6 rounded"
                      style={{
                        backgroundColor: val === 0 ? `rgba(255,255,255,${alpha})` : `rgba(56,189,248,${alpha})`,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2-col Donuts */}
      <section className="grid grid-cols-1 gap-8 border-t border-[#232A38] pt-6 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-[18px] font-bold text-white">Metode Pembayaran</h2>
          <div className="h-[220px]">
            {methodDonut.length === 0 ? (
              <p className="py-16 text-center text-xs text-[#8B93A3]">Belum ada transaksi</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={methodDonut} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={3}>
                    {methodDonut.map((entry, idx) => (
                      <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#121722", border: "1px solid #232A38", borderRadius: 12, fontSize: 12 }}
                    formatter={(val) => formatRupiah(Number(val) || 0)}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-[18px] font-bold text-white">Status Booking</h2>
          <div className="h-[220px]">
            {statusDonut.length === 0 ? (
              <p className="py-16 text-center text-xs text-[#8B93A3]">Belum ada booking</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusDonut} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={3}>
                    {statusDonut.map((entry, idx) => (
                      <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#121722", border: "1px solid #232A38", borderRadius: 12, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Horizontal Bar Rankings */}
      <section className="grid grid-cols-1 gap-8 border-t border-[#232A38] pt-6 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-[18px] font-bold text-white">Meja Terlaris</h2>
          <div className="h-[220px]">
            {topStations.length === 0 ? (
              <p className="py-16 text-center text-xs text-[#8B93A3]">Belum ada data</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topStations} layout="vertical" margin={{ left: 20, right: 16 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={90} stroke="#8B93A3" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "#121722", border: "1px solid #232A38", borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="count" fill="#38BDF8" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div>
          <h2 className="mb-3 text-[18px] font-bold text-white">Menu Terlaris</h2>
          <div className="h-[220px]">
            {topMenus.length === 0 ? (
              <p className="py-16 text-center text-xs text-[#8B93A3]">Belum ada data</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topMenus} layout="vertical" margin={{ left: 20, right: 16 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={120} stroke="#8B93A3" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "#121722", border: "1px solid #232A38", borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="count" fill="#FFD60A" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Recent Transactions Table (border-less, hairline rows) */}
      <section className="border-t border-[#232A38] pt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[18px] font-bold text-white">Transaksi Terbaru</h2>
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={txQuery}
              onChange={(e) => setTxQuery(e.target.value)}
              placeholder="Cari kode / nama..."
              className="h-9 rounded-full bg-[#121722] px-3.5 text-xs text-white placeholder:text-[#8B93A3] outline-none"
            />
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value as "all" | "ps" | "food")}
              className="h-9 rounded-full bg-[#121722] px-3 text-xs text-white outline-none"
            >
              <option value="all">Semua</option>
              <option value="ps">PS</option>
              <option value="food">Tal.Food</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-[#232A38] text-[11px] text-[#8B93A3]">
              <tr>
                <th className="py-2.5 pr-3">Kode</th>
                <th className="py-2.5 pr-3">Tipe</th>
                <th className="py-2.5 pr-3">Pelanggan</th>
                <th className="py-2.5 pr-3">Tanggal</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232A38]">
              {txRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#8B93A3]">
                    Belum ada transaksi pada rentang ini.
                  </td>
                </tr>
              ) : (
                txRows.slice(0, 40).map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-3 font-mono text-[#38BDF8]">{r.code}</td>
                    <td className="py-3 pr-3 text-slate-300">{r.type === "ps" ? "PS" : "Tal.Food"}</td>
                    <td className="py-3 pr-3 font-semibold text-white">{r.name}</td>
                    <td className="py-3 pr-3 font-mono text-[#8B93A3]">{r.date}</td>
                    <td className="py-3 pr-3">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: r.paid ? "#34D399" : "#F87171" }}
                        />
                        <span style={{ color: r.paid ? "#34D399" : "#F87171" }}>
                          {r.paid ? (r.demo ? "Lunas (demo)" : "Lunas") : "Belum bayar"}
                        </span>
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-white">
                      {formatRupiah(r.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
