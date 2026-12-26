"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { formatRupiah } from "@/lib/domain/codes";
import { formatTimeJkt, getBookingDisplayStatus } from "@/lib/admin/normalize";
import { Kosi } from "@/components/ui/Kosi";
import { press, sheet, slide } from "@/lib/admin/motion";
import type { ZoneKey } from "@/components/admin/AdminReferencePrimitives";

export interface MobileTodayBooking {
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
  amount_idr: number;
  cover_url?: string | null;
}

export interface MobileNeedAction {
  id: string;
  title: string;
  subtitle: string;
  cta: string;
  onClick: () => void;
}

export interface MobileZoneSummary {
  zone: ZoneKey;
  occupied: number;
  total: number;
  body: string;
  tab: string;
}

export function AdminMobileToday({
  revenueToday,
  revenueYesterday,
  occupied,
  totalStations,
  todayBookingsCount,
  unpaidCount,
  hourlyData,
  dayOffset,
  onChangeDayOffset,
  statusFilter,
  onChangeStatusFilter,
  zoneFilter,
  onChangeZoneFilter,
  payFilter,
  onChangePayFilter,
  needActions,
  zones,
  bookings,
  serverNowMs,
  onOpenBooking,
  onQuickAction,
}: {
  revenueToday: number;
  revenueYesterday: number;
  occupied: number;
  totalStations: number;
  todayBookingsCount: number;
  unpaidCount: number;
  hourlyData: { label: string; total: number }[];
  dayOffset: number;
  onChangeDayOffset: (d: number) => void;
  statusFilter: string;
  onChangeStatusFilter: (v: string) => void;
  zoneFilter: ZoneKey | "all";
  onChangeZoneFilter: (v: ZoneKey | "all") => void;
  payFilter: string;
  onChangePayFilter: (v: string) => void;
  needActions: MobileNeedAction[];
  zones: MobileZoneSummary[];
  bookings: MobileTodayBooking[];
  serverNowMs: number;
  onOpenBooking: (b: MobileTodayBooking) => void;
  onQuickAction: (b: MobileTodayBooking) => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [doneExpanded, setDoneExpanded] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // B.2: Avoid absurd "+3963%" when yesterday is tiny or zero
  const vsYesterdayText = useMemo(() => {
    const diff = revenueToday - revenueYesterday;
    if (revenueYesterday < 10000) {
      if (diff === 0) return "Sama dengan kemarin";
      return `${diff > 0 ? "+" : ""}${formatRupiah(diff)} vs kemarin`;
    }
    const pct = Math.round((diff / revenueYesterday) * 100);
    return `${pct >= 0 ? "+" : ""}${pct}% vs kemarin`;
  }, [revenueToday, revenueYesterday]);

  const activeBookings = bookings.filter((b) => {
    const meta = getBookingDisplayStatus(b, serverNowMs);
    return meta.key !== "done" && meta.key !== "expired";
  });
  const doneBookings = bookings.filter((b) => {
    const meta = getBookingDisplayStatus(b, serverNowMs);
    return meta.key === "done" || meta.key === "expired";
  });

  const safeHourly = hourlyData.map((d) => ({
    ...d,
    total: Math.max(0, d.total),
  }));

  const handleFilterDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 400) {
      setFilterOpen(false);
    }
  };

  const dayTabs = ["Hari ini", "Besok", "Lusa", "+3"];
  const hasFilter = statusFilter !== "all" || zoneFilter !== "all" || payFilter !== "all";

  return (
    <div className="md:hidden">
      {/* Collapsing sticky header: 32px -> 17px + blur ONLY after scroll */}
      <header
        className={`sticky top-0 z-30 -mx-4 flex items-center justify-between px-4 transition-all duration-150 ${
          scrolled
            ? "h-[52px] border-b border-[#232A38] bg-[#0B0F17]/88 backdrop-blur-xl"
            : "h-[56px] bg-transparent"
        }`}
      >
        <h1
          className={`font-display font-extrabold text-white transition-all duration-150 ${
            scrolled ? "text-[17px]" : "text-[32px] leading-none"
          }`}
        >
          Hari Ini
        </h1>

        <motion.button
          type="button"
          {...press}
          onClick={() => setFilterOpen(true)}
          className={`inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] font-bold ${
            hasFilter ? "bg-[#38BDF8]/18 text-[#38BDF8]" : "bg-[#121722] text-white"
          }`}
        >
          <span>Filter</span>
        </motion.button>
      </header>

      <div className="space-y-7 pt-3 pb-[calc(64px+env(safe-area-inset-bottom,0px)+24px)]">
        {/* Segmented Date Picker */}
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-[#121722] p-1">
          {dayTabs.map((lbl, idx) => {
            const active = dayOffset === idx;
            return (
              <motion.button
                key={lbl}
                type="button"
                {...press}
                onClick={() => onChangeDayOffset(idx)}
                className={`relative h-[38px] cursor-pointer rounded-xl text-[12px] font-bold ${
                  active ? "text-[#0B0F17]" : "text-[#8B93A3]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-date-seg"
                    transition={slide}
                    className="absolute inset-0 rounded-xl bg-[#CFE8FF]"
                  />
                )}
                <span className="relative z-10">{lbl}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Omzet 34px + 3-col metrics + 120px chart */}
        <section className="space-y-4">
          <div>
            <p className="font-mono text-[34px] font-extrabold leading-none tracking-tight text-white">
              {formatRupiah(revenueToday)}
            </p>
            <p className="mt-1.5 text-[13px] font-semibold text-[#34D399]">
              {vsYesterdayText}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 border-y border-[#232A38] py-3 text-center">
            <div>
              <p className="text-[11px] font-semibold text-[#8B93A3]">Meja</p>
              <p className="mt-0.5 font-mono text-[16px] font-extrabold text-[#38BDF8]">
                {occupied}/{totalStations}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#8B93A3]">Booking</p>
              <p className="mt-0.5 font-mono text-[16px] font-extrabold text-white">
                {todayBookingsCount}
              </p>
            </div>
            <motion.button
              type="button"
              {...press}
              onClick={() => onChangePayFilter("unpaid")}
              className="cursor-pointer"
            >
              <p className="text-[11px] font-semibold text-[#8B93A3]">Belum bayar</p>
              <p className="mt-0.5 font-mono text-[16px] font-extrabold text-[#F87171]">
                {unpaidCount}
              </p>
            </motion.button>
          </div>

          <div className="relative h-[120px] w-full">
            {!safeHourly.some((d) => d.total > 0) && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-xs text-[#8B93A3]">
                Belum ada transaksi lunas
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={safeHourly} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
                <XAxis dataKey="label" stroke="#8B93A3" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121722",
                    border: "1px solid #232A38",
                    borderRadius: 10,
                    fontSize: 12,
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
                  baseValue={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* B.5 Perlu tindakan (BEFORE folders!) */}
        {needActions.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-[18px] font-extrabold text-white">
              Perlu tindakan <span className="font-mono text-sm text-[#F87171]">{needActions.length}</span>
            </h2>
            <div className="divide-y divide-[#232A38]">
              {needActions.slice(0, 6).map((item) => (
                <div key={item.id} className="flex min-h-[56px] items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold text-white">{item.title}</p>
                    <p className="truncate text-[12px] text-[#8B93A3]">{item.subtitle}</p>
                  </div>
                  <motion.button
                    type="button"
                    {...press}
                    onClick={item.onClick}
                    className="h-[40px] shrink-0 cursor-pointer rounded-full bg-[#FFD60A] px-4 text-[12px] font-extrabold text-[#0B0F17]"
                  >
                    {item.cta}
                  </motion.button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* B.6 Horizontal Snap Folders (150px wide) */}
        <section className="space-y-2.5">
          <h2 className="text-[18px] font-extrabold text-white">Zona</h2>
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
            {zones.map((z) => {
              const isSelected = zoneFilter === z.zone;
              return (
                <motion.button
                  key={z.zone}
                  type="button"
                  {...press}
                  onClick={() => onChangeZoneFilter(isSelected ? "all" : z.zone)}
                  style={{ backgroundColor: isSelected ? z.tab : z.body }}
                  className="w-[150px] shrink-0 snap-start cursor-pointer rounded-[18px] p-4 text-left"
                >
                  <p className="font-mono text-[13px] font-bold text-white">{z.zone}</p>
                  <p className="mt-2 font-mono text-[12px] text-[#CFE8FF]">
                    {z.occupied}/{z.total} terpakai
                  </p>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* B.7 Full-width Booking Rows */}
        <section className="space-y-2">
          <h2 className="text-[18px] font-extrabold text-white">
            Booking <span className="font-mono text-sm text-[#8B93A3]">{activeBookings.length}</span>
          </h2>

          {activeBookings.length === 0 ? (
            <p className="py-6 text-center text-[14px] text-[#8B93A3]">
              Belum ada booking aktif.
            </p>
          ) : (
            <div className="divide-y divide-[#232A38]">
              {activeBookings.map((b) => {
                const meta = getBookingDisplayStatus(b, serverNowMs);
                const dotColor =
                  meta.color === "blue"
                    ? "#38BDF8"
                    : meta.color === "green"
                      ? "#34D399"
                      : meta.color === "red"
                        ? "#F87171"
                        : "#FFD60A";
                const ctaLabel =
                  b.payment_status !== "paid"
                    ? "Bayar"
                    : b.status === "confirmed"
                      ? "Check-in"
                      : "Detail";

                return (
                  <div
                    key={b.id}
                    className="flex min-h-[76px] items-center gap-3 py-3"
                    onClick={() => onOpenBooking(b)}
                  >
                    <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#171E2C]">
                      {b.cover_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={b.cover_url}
                          alt={b.station_name || "Booking"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Kosi size={34} mood="happy" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-bold text-white">
                        {b.customer_name || "Tamu"}
                      </p>
                      <p className="truncate font-mono text-[12px] text-[#8B93A3]">
                        {formatTimeJkt(b.start_at)}–{formatTimeJkt(b.end_at)} · {b.station_name}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1.5 text-[12px] font-semibold">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span style={{ color: dotColor }}>{meta.label}</span>
                      </p>
                    </div>

                    <motion.button
                      type="button"
                      {...press}
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickAction(b);
                      }}
                      className={`h-[40px] shrink-0 cursor-pointer rounded-full px-3.5 text-[12px] font-extrabold ${
                        b.payment_status !== "paid"
                          ? "bg-[#FFD60A] text-[#0B0F17]"
                          : "bg-[#CFE8FF] text-[#0B0F17]"
                      }`}
                    >
                      {ctaLabel}
                    </motion.button>
                  </div>
                );
              })}
            </div>
          )}

          {/* B.8 Collapsible Past / Done Bookings */}
          {doneBookings.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setDoneExpanded((v) => !v)}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-between text-[13px] font-bold text-[#8B93A3]"
              >
                <span>Selesai ({doneBookings.length})</span>
                <span>{doneExpanded ? "Tutup" : "Lihat"}</span>
              </button>
              {doneExpanded && (
                <div className="divide-y divide-[#232A38]/60">
                  {doneBookings.map((b) => (
                    <div
                      key={b.id}
                      onClick={() => onOpenBooking(b)}
                      className="flex min-h-[52px] items-center justify-between py-2 text-[13px] text-[#8B93A3]"
                    >
                      <span className="truncate font-semibold">{b.customer_name}</span>
                      <span className="font-mono text-[12px]">
                        {formatTimeJkt(b.start_at)}–{formatTimeJkt(b.end_at)} · {b.station_name}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Draggable Filter Bottom Sheet */}
      <AnimatePresence>
        {filterOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setFilterOpen(false)}
            className="fixed inset-0 z-[120] flex items-end bg-black/70"
          >
            <motion.div
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={handleFilterDragEnd}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={sheet}
              onClick={(e) => e.stopPropagation()}
              className="w-full space-y-5 rounded-t-[24px] bg-[#121722] p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]"
            >
              <div className="mx-auto h-1.5 w-10 rounded-full bg-white/20" />
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-white">Filter</h3>
                {hasFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      onChangeStatusFilter("all");
                      onChangeZoneFilter("all");
                      onChangePayFilter("all");
                    }}
                    className="text-xs font-bold text-[#F87171]"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#8B93A3]">Status</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["all", "Semua"],
                    ["playing", "Sedang main"],
                    ["upcoming", "Akan datang"],
                    ["unpaid", "Perlu tindakan"],
                  ].map(([v, l]) => (
                    <motion.button
                      key={v}
                      type="button"
                      {...press}
                      onClick={() => onChangeStatusFilter(v)}
                      className={`h-10 rounded-full px-4 text-xs font-bold ${
                        statusFilter === v
                          ? "bg-[#38BDF8] text-[#0B0F17]"
                          : "bg-[#171E2C] text-white"
                      }`}
                    >
                      {l}
                    </motion.button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#8B93A3]">Pembayaran</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["all", "Semua"],
                    ["paid", "Lunas"],
                    ["unpaid", "Belum bayar"],
                  ].map(([v, l]) => (
                    <motion.button
                      key={v}
                      type="button"
                      {...press}
                      onClick={() => onChangePayFilter(v)}
                      className={`h-10 rounded-full px-4 text-xs font-bold ${
                        payFilter === v
                          ? "bg-[#38BDF8] text-[#0B0F17]"
                          : "bg-[#171E2C] text-white"
                      }`}
                    >
                      {l}
                    </motion.button>
                  ))}
                </div>
              </div>

              <motion.button
                type="button"
                {...press}
                onClick={() => setFilterOpen(false)}
                className="h-12 w-full rounded-full bg-[#CFE8FF] text-sm font-extrabold text-[#0B0F17]"
              >
                Terapkan
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
