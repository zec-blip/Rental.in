"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  formatTimeJkt,
  getBookingDisplayStatus,
  getDateJkt,
  getStationGroup,
  naturalCompareNames,
} from "@/lib/admin/normalize";
import { adminSpring } from "@/lib/admin/motion";

export interface TimelineStation {
  id: string;
  name: string;
  type?: string;
}

export interface TimelineBooking {
  id: string;
  code: string;
  station_id: string;
  station_name?: string;
  customer_name: string;
  start_at: string;
  end_at: string;
  start_ms: number;
  end_ms: number;
  status: string;
  payment_status: string;
  amount_idr: number;
}

const START_HOUR = 10;
const END_HOUR = 24;
const HOUR_PX = 140; // Minimum 140px per 1 hour!
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
const GRID_WIDTH_PX = HOURS.length * HOUR_PX;

function minutesSinceMidnightJkt(ms: number): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(ms));
  const [h, m] = parts.split(":").map(Number);
  return (h === 24 ? 0 : h) * 60 + m;
}

const COLOR_STYLES = {
  blue: { bg: "rgba(56, 189, 248, 0.24)", text: "#E0F2FE", dot: "#38BDF8" },
  yellow: { bg: "rgba(255, 214, 10, 0.22)", text: "#FEF08A", dot: "#FFD60A" },
  green: { bg: "rgba(52, 211, 153, 0.22)", text: "#D1FAE5", dot: "#34D399" },
  red: { bg: "rgba(248, 113, 113, 0.22)", text: "#FEE2E2", dot: "#F87171" },
  gray: { bg: "rgba(139, 147, 163, 0.18)", text: "#CBD5E1", dot: "#8B93A3" },
};

export function AdminTimelineSchedule({
  stations,
  bookings,
  serverNowMs,
  todayJkt,
  selectedStationId,
  onSelectStation,
}: {
  stations: TimelineStation[];
  bookings: TimelineBooking[];
  serverNowMs: number;
  todayJkt: string;
  selectedStationId: string | null;
  onSelectStation: (stationId: string) => void;
}) {
  const activeDateKey = todayJkt || getDateJkt(serverNowMs);
  const [collapsedZones, setCollapsedZones] = useState<Record<string, boolean>>({});

  const grouped = useMemo(() => {
    const map: Record<"VIP Room" | "PS4" | "Meja Board", TimelineStation[]> = {
      "VIP Room": [],
      PS4: [],
      "Meja Board": [],
    };
    for (const s of stations) {
      map[getStationGroup(s.name, s.type)].push(s);
    }
    for (const k of Object.keys(map) as (keyof typeof map)[]) {
      map[k].sort((a, b) => naturalCompareNames(a.name, b.name));
    }
    return (["VIP Room", "PS4", "Meja Board"] as const).map((zone) => ({
      zone,
      items: map[zone],
    }));
  }, [stations]);

  const bookingsByStation = useMemo(() => {
    const map = new Map<string, TimelineBooking[]>();
    for (const b of bookings) {
      if (b.status === "cancelled" || b.status === "no_show") continue;
      if (getDateJkt(b.start_at) !== activeDateKey) continue;
      const arr = map.get(b.station_id) ?? [];
      arr.push(b);
      map.set(b.station_id, arr);
    }
    return map;
  }, [bookings, activeDateKey]);

  const nowMin = minutesSinceMidnightJkt(serverNowMs);
  const nowLeftPx = ((nowMin - START_HOUR * 60) / 60) * HOUR_PX;
  const showNowLine = nowMin >= START_HOUR * 60 && nowMin <= END_HOUR * 60;

  const toggleZone = (zone: string) => {
    setCollapsedZones((prev) => ({ ...prev, [zone]: !prev[zone] }));
  };

  return (
    <div className="space-y-6">
      {/* Header + Minimal color key */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#232A38] pb-4">
        <div>
          <h1 className="font-display text-[28px] font-bold text-white">Jadwal</h1>
          <p className="text-xs text-[#8B93A3]">
            {activeDateKey} · {formatTimeJkt(serverNowMs)} WIB
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-[#8B93A3]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#38BDF8]" /> Sedang main
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#FFD60A]" /> Akan datang
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#8B93A3]" /> Selesai
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F87171]" /> Terlambat / Belum bayar
          </span>
        </div>
      </div>

      {/* Desktop Horizontal Scrollable Timeline (1 hour = 120px) */}
      <div className="hidden overflow-x-auto pb-2 md:block">
        <div style={{ width: `${156 + GRID_WIDTH_PX}px` }}>
          {/* Sticky Hour Header */}
          <div className="grid grid-cols-[156px_1fr] items-end border-b border-[#232A38] pb-2">
            <span className="sticky left-0 z-30 bg-[#0B0F17] text-[11px] font-bold uppercase tracking-wider text-[#8B93A3]">
              Meja
            </span>
            <div className="relative flex font-mono text-[10px] text-[#8B93A3]">
              {HOURS.map((h) => (
                <span key={h} style={{ width: `${HOUR_PX}px` }} className="shrink-0 pl-1.5">
                  {String(h).padStart(2, "0")}.00
                </span>
              ))}
              {showNowLine && (
                <span
                  style={{ left: `${nowLeftPx}px` }}
                  className="pointer-events-none absolute -bottom-1 -translate-x-1/2 rounded bg-[#F87171] px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-[#0B0F17]"
                >
                  SEKARANG
                </span>
              )}
            </div>
          </div>

          {/* Zone rows */}
          <div className="divide-y divide-[#232A38]/60">
            {grouped.map(({ zone, items }) => {
              const isCollapsed = Boolean(collapsedZones[zone]);
              return (
                <div key={zone}>
                  <button
                    type="button"
                    onClick={() => toggleZone(zone)}
                    className="sticky left-0 z-20 flex h-10 cursor-pointer items-center gap-2 bg-[#0B0F17] pr-4 text-left text-xs font-extrabold uppercase tracking-wider text-white hover:text-[#38BDF8]"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      className="transition-transform duration-150"
                      style={{ transform: isCollapsed ? "rotate(-90deg)" : "rotate(0deg)" }}
                      aria-hidden="true"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                    <span>{zone}</span>
                    <span className="font-mono text-[11px] text-[#8B93A3]">({items.length})</span>
                  </button>

                  {!isCollapsed && (
                    <div className="divide-y divide-[#232A38]/40">
                      {items.map((st) => {
                        const rowBookings = bookingsByStation.get(st.id) ?? [];
                        const isSelected = selectedStationId === st.id;
                        return (
                          <div
                            key={st.id}
                            onClick={() => onSelectStation(st.id)}
                            className={`grid h-14 cursor-pointer grid-cols-[156px_1fr] items-center transition-colors ${
                              isSelected ? "bg-[#171E2C]" : "hover:bg-[#121722]/60"
                            }`}
                          >
                            <span className="sticky left-0 z-20 truncate bg-[#0B0F17] pr-3 font-mono text-xs font-bold text-slate-200">
                              {st.name}
                            </span>

                            <div className="relative h-full" style={{ width: `${GRID_WIDTH_PX}px` }}>
                              {/* Subtle vertical hour ticks */}
                              <div className="pointer-events-none absolute inset-0 flex">
                                {HOURS.map((h) => (
                                  <span
                                    key={h}
                                    style={{ width: `${HOUR_PX}px` }}
                                    className="shrink-0 border-l border-[#232A38]/40"
                                  />
                                ))}
                              </div>

                              {/* SEKARANG line sits BEHIND booking blocks (z-[5]) */}
                              {showNowLine && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-y-0 z-[5] w-[1.5px] bg-[#F87171]/60"
                                  style={{ left: `${nowLeftPx}px` }}
                                />
                              )}

                              {/* Booking pill blocks: ALWAYS name + time inside, height 40px, padding 0 12px */}
                              {rowBookings.map((b) => {
                                const bStartMin = Math.max(
                                  START_HOUR * 60,
                                  minutesSinceMidnightJkt(b.start_ms)
                                );
                                const bEndMin = Math.min(
                                  END_HOUR * 60,
                                  minutesSinceMidnightJkt(b.end_ms)
                                );
                                if (bEndMin <= bStartMin) return null;
                                const leftPx = ((bStartMin - START_HOUR * 60) / 60) * HOUR_PX;
                                const rawWidthPx = ((bEndMin - bStartMin) / 60) * HOUR_PX;
                                const widthPx = Math.max(112, rawWidthPx);

                                const meta = getBookingDisplayStatus(b, serverNowMs);
                                const isPastOrDone = meta.key === "done" || meta.key === "expired";
                                const isRedIssue = meta.key === "late" || meta.key === "unpaid";
                                const c = isPastOrDone
                                  ? COLOR_STYLES.gray
                                  : isRedIssue
                                    ? COLOR_STYLES.red
                                    : COLOR_STYLES[meta.color];

                                const timeStr = `${formatTimeJkt(b.start_at)}–${formatTimeJkt(b.end_at)}`;
                                const displayName = b.customer_name || "Tamu";
                                const statusSuffix = isPastOrDone
                                  ? " · Selesai"
                                  : isRedIssue
                                    ? ` · ${meta.label}`
                                    : "";

                                return (
                                  <motion.button
                                    key={b.id}
                                    type="button"
                                    whileTap={{ scale: 0.96, transition: adminSpring.press }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSelectStation(st.id);
                                    }}
                                    style={{
                                      left: `${leftPx}px`,
                                      width: `${widthPx}px`,
                                      height: "40px",
                                      padding: "0 12px",
                                      backgroundColor: c.bg,
                                      color: c.text,
                                    }}
                                    title={`${displayName} · ${timeStr} (${isPastOrDone ? "Selesai" : meta.label})`}
                                    className="absolute top-1/2 z-20 flex -translate-y-1/2 cursor-pointer flex-col justify-center overflow-hidden rounded-[12px] text-left"
                                  >
                                    <span className="relative z-10 truncate text-[13px] font-bold leading-tight text-white">
                                      {displayName}
                                    </span>
                                    <span
                                      className="relative z-10 truncate font-mono text-[11px] leading-tight opacity-90"
                                      style={{ color: c.text }}
                                    >
                                      {timeStr}
                                      {statusSuffix}
                                    </span>
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Compact Agenda List */}
      <div className="divide-y divide-[#232A38] md:hidden">
        {grouped.map(({ zone, items }) => (
          <div key={zone} className="py-3 first:pt-0">
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#8B93A3]">
              {zone}
            </p>
            <div className="divide-y divide-[#232A38]/50">
              {items.map((st) => {
                const rowBookings = bookingsByStation.get(st.id) ?? [];
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectStation(st.id)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2 text-left transition-transform active:scale-[0.98]"
                  >
                    <span className="font-mono text-xs font-bold text-white">{st.name}</span>
                    {rowBookings.length === 0 ? (
                      <span className="text-[11px] text-[#8B93A3]">—</span>
                    ) : (
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {rowBookings.map((b) => {
                          const meta = getBookingDisplayStatus(b, serverNowMs);
                          const c = COLOR_STYLES[meta.color];
                          return (
                            <span
                              key={b.id}
                              style={{ backgroundColor: c.bg, color: c.text }}
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold"
                            >
                              {formatTimeJkt(b.start_at)}–{formatTimeJkt(b.end_at)} {b.customer_name}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
