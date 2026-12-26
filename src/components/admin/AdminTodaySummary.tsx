"use client";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { formatRupiah } from "@/lib/domain/codes";

export function AdminTodaySummary({
  revenueToday,
  revenueYesterday,
  occupied,
  totalStations,
  todayBookingsCount,
  activeFoodCount,
  unpaidCount,
  hourlyData,
  onClickUnpaid,
}: {
  revenueToday: number;
  revenueYesterday: number;
  occupied: number;
  totalStations: number;
  todayBookingsCount: number;
  activeFoodCount: number;
  unpaidCount: number;
  hourlyData: { label: string; total: number }[];
  onClickUnpaid: () => void;
}) {
  const delta =
    revenueYesterday === 0
      ? revenueToday > 0
        ? "+100%"
        : "0%"
      : `${Math.round(((revenueToday - revenueYesterday) / revenueYesterday) * 100) >= 0 ? "+" : ""}${Math.round(((revenueToday - revenueYesterday) / revenueYesterday) * 100)}%`;

  const hasData = hourlyData.some((d) => d.total > 0);

  return (
    <div className="space-y-4 border-b border-[#232A38] pb-6">
      {/* Single flat summary row (NO cards, NO borders, uniform spacing, no stray colon) */}
      <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 text-xs">
        <div className="inline-flex items-baseline gap-1.5">
          <span className="text-[#8B93A3]">Omzet hari ini</span>
          <strong className="font-mono text-base font-bold text-white">
            {formatRupiah(revenueToday)}
          </strong>
          <span className="text-[11px] text-[#34D399]">{delta} vs kemarin</span>
        </div>

        <div className="inline-flex items-baseline gap-1.5">
          <span className="text-[#8B93A3]">Meja</span>
          <strong className="font-mono text-sm font-bold text-[#38BDF8]">
            {occupied}/{totalStations}
          </strong>
        </div>

        <div className="inline-flex items-baseline gap-1.5">
          <span className="text-[#8B93A3]">Booking</span>
          <strong className="font-mono text-sm font-bold text-white">
            {todayBookingsCount}
          </strong>
        </div>

        <div className="inline-flex items-baseline gap-1.5">
          <span className="text-[#8B93A3]">Pesanan aktif</span>
          <strong className="font-mono text-sm font-bold text-[#FFD60A]">
            {activeFoodCount}
          </strong>
        </div>

        <button
          type="button"
          onClick={onClickUnpaid}
          className="inline-flex cursor-pointer items-baseline gap-1.5 font-semibold text-[#F87171] hover:underline"
        >
          <span>Belum dibayar</span>
          <strong className="font-mono text-sm font-bold">{unpaidCount}</strong>
        </button>
      </div>

      {/* Compact 140px hourly revenue chart */}
      <div className="relative h-[140px] w-full">
        {!hasData && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-xs text-[#8B93A3]">
            Belum ada transaksi lunas hari ini
          </div>
        )}
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={hourlyData} margin={{ top: 6, right: 6, left: 6, bottom: 0 }}>
            <XAxis dataKey="label" stroke="#8B93A3" fontSize={10} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#121722",
                border: "1px solid #232A38",
                borderRadius: 10,
                fontSize: 11,
              }}
              formatter={(v) => formatRupiah(Number(v) || 0)}
            />
            <Area
              type="monotone"
              dataKey="total"
              stroke="#38BDF8"
              strokeWidth={2}
              fill="#38BDF8"
              fillOpacity={0.14}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
