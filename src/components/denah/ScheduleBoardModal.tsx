"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { getWibParts, wibDateToMs } from "@/lib/domain/dateFormat";
import {
  getOperatingHoursForWib,
  minutesToDot,
} from "@/lib/domain/schedule";
import { useVenue, useVenueClock } from "@/lib/realtime/VenueProvider";
import type { StationType } from "@/types/rentalin";

interface ScheduleBoardModalProps {
  open: boolean;
  dayOffset: number;
  onDayOffsetChange: (offset: number) => void;
  onClose: () => void;
  onSelectStation: (stationId: string) => void;
}

type SlotState = "free" | "booked" | "playing";

export function ScheduleBoardModal({
  open,
  dayOffset,
  onDayOffsetChange,
  onClose,
  onSelectStation,
}: ScheduleBoardModalProps) {
  const { stations, bookings, sessions } = useVenue();
  const nowMs = useVenueClock();
  const [viewMode, setViewMode] = useState<"timeline" | "table">("timeline");
  const [zoneFilter, setZoneFilter] = useState<"all" | StationType>("all");

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const dayMeta = useMemo(() => {
    const targetMs = nowMs + dayOffset * 24 * 60 * 60 * 1000;
    const wib = getWibParts(targetMs);
    const hours = getOperatingHoursForWib(wib.year, wib.month, wib.day);
    const dayStartMs = wibDateToMs(wib.year, wib.month, wib.day, 0, 0);
    const label = new Date(dayStartMs).toLocaleDateString("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "Asia/Jakarta",
    });
    return { wib, hours, dayStartMs, label };
  }, [nowMs, dayOffset]);

  const nowWib = useMemo(() => getWibParts(nowMs), [nowMs]);
  const isToday = dayMeta.wib.dateKey === nowWib.dateKey;
  const nowPct = isToday
    ? Math.max(
        0,
        Math.min(
          100,
          ((nowWib.minutesOfDay - dayMeta.hours.openMin) /
            (dayMeta.hours.closeMin - dayMeta.hours.openMin)) *
            100
        )
      )
    : null;

  const hourMarks = useMemo(() => {
    const marks: number[] = [];
    const firstHour = Math.ceil(dayMeta.hours.openMin / 60) * 60;
    for (let m = firstHour; m <= dayMeta.hours.closeMin; m += 60) {
      marks.push(m);
    }
    return marks;
  }, [dayMeta.hours]);

  const halfHourRows = useMemo(() => {
    const rows: { startMin: number; endMin: number }[] = [];
    if (dayMeta.hours.openMin % 30 !== 0) {
      const next = Math.ceil(dayMeta.hours.openMin / 30) * 30;
      rows.push({ startMin: dayMeta.hours.openMin, endMin: next });
    }
    const startAligned = Math.ceil(dayMeta.hours.openMin / 30) * 30;
    for (let m = startAligned; m < dayMeta.hours.closeMin; m += 30) {
      rows.push({
        startMin: m,
        endMin: Math.min(dayMeta.hours.closeMin, m + 30),
      });
    }
    return rows;
  }, [dayMeta.hours]);

  const stationIntervals = useMemo(() => {
    const map = new Map<
      string,
      { startMin: number; endMin: number; kind: "playing" | "booked"; label: string }[]
    >();
    const openMin = dayMeta.hours.openMin;
    const closeMin = dayMeta.hours.closeMin;

    for (const s of sessions) {
      if (s.closed_at) continue;
      const sStart = Date.parse(s.started_at);
      const sEnd = Date.parse(s.ends_at);
      if (sEnd <= dayMeta.dayStartMs || sStart >= dayMeta.dayStartMs + 24 * 3600000)
        continue;
      const startMin = Math.max(
        openMin,
        Math.round((sStart - dayMeta.dayStartMs) / 60000)
      );
      const endMin = Math.min(
        closeMin,
        Math.round((sEnd - dayMeta.dayStartMs) / 60000)
      );
      if (endMin <= startMin) continue;
      const arr = map.get(s.station_id) ?? [];
      arr.push({
        startMin,
        endMin,
        kind: "playing",
        label: `${minutesToDot(startMin)}–${minutesToDot(endMin)} MAIN`,
      });
      map.set(s.station_id, arr);
    }

    for (const b of bookings) {
      const active =
        b.status === "confirmed" ||
        b.status === "checked_in" ||
        (b.status === "pending" &&
          (!b.expires_at || Date.parse(b.expires_at) > nowMs));
      if (!active) continue;
      const bStart = Date.parse(b.start_at);
      const bEnd = Date.parse(b.end_at);
      if (bEnd <= dayMeta.dayStartMs || bStart >= dayMeta.dayStartMs + 24 * 3600000)
        continue;
      const startMin = Math.max(
        openMin,
        Math.round((bStart - dayMeta.dayStartMs) / 60000)
      );
      const endMin = Math.min(
        closeMin,
        Math.round((bEnd - dayMeta.dayStartMs) / 60000)
      );
      if (endMin <= startMin) continue;
      const arr = map.get(b.station_id) ?? [];
      arr.push({
        startMin,
        endMin,
        kind: b.status === "checked_in" ? "playing" : "booked",
        label: `${minutesToDot(startMin)}–${minutesToDot(endMin)}`,
      });
      map.set(b.station_id, arr);
    }

    return map;
  }, [sessions, bookings, dayMeta, nowMs]);

  if (!open || typeof document === "undefined") return null;

  const groups: { type: StationType; title: string }[] = [
    { type: "reguler", title: "Reguler · PS4" },
    { type: "vip", title: "VIP Room · PS5" },
    { type: "board", title: "Area Board Game" },
  ];

  const visibleGroups = groups.filter(
    (g) => zoneFilter === "all" || g.type === zoneFilter
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Slot Terbooking"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 120,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "12px",
        backgroundColor: "rgba(5, 7, 12, 0.84)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 text-white shadow-2xl"
        style={{ backgroundColor: "#11131A" }}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </span>
            <div>
              <h2 className="font-display text-lg sm:text-xl">
                Slot Terbooking · {dayMeta.label}
              </h2>
              <p className="font-mono text-xs text-[#38BDF8]">
                {dayMeta.hours.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-white/10 bg-white/[0.04] p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode("timeline")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                  viewMode === "timeline"
                    ? "bg-[#38BDF8] text-[#0B0F17]"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="3" y1="6" x2="15" y2="6" />
                  <line x1="7" y1="12" x2="21" y2="12" />
                  <line x1="4" y1="18" x2="14" y2="18" />
                </svg>
                Timeline
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                  viewMode === "table"
                    ? "bg-[#38BDF8] text-[#0B0F17]"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <line x1="3" y1="9" x2="21" y2="9" />
                  <line x1="3" y1="15" x2="21" y2="15" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                </svg>
                Tabel 30 Mnt
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal jadwal"
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              Tutup
            </button>
          </div>
        </div>

        {/* Controls & Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {[0, 1, 2, 3].map((off) => {
              const tMs = nowMs + off * 24 * 3600000;
              const lbl =
                off === 0
                  ? "Hari Ini"
                  : new Date(tMs).toLocaleDateString("id-ID", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      timeZone: "Asia/Jakarta",
                    });
              return (
                <button
                  key={off}
                  type="button"
                  onClick={() => onDayOffsetChange(off)}
                  className={`rounded-lg px-2.5 py-1 font-bold transition-colors ${
                    dayOffset === off
                      ? "bg-[#38BDF8] text-[#0B0F17]"
                      : "bg-white/[0.05] text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as "all" | StationType)}
              aria-label="Filter kategori meja"
              className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs font-bold text-white outline-none"
            >
              <option value="all" className="bg-[#11131A]">
                Semua Kategori
              </option>
              <option value="reguler" className="bg-[#11131A]">
                Reguler PS4
              </option>
              <option value="vip" className="bg-[#11131A]">
                VIP Room PS5
              </option>
              <option value="board" className="bg-[#11131A]">
                Board Game
              </option>
            </select>
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
              Sedang Dimainkan
            </span>
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#38BDF8]" />
              Sudah Terbooking
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/40" />
              Slot Tersedia
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-5">
          {viewMode === "timeline" ? (
            <div className="min-w-[680px] space-y-5">
              {/* Hour axis */}
              <div
                className="ml-32 h-5 border-b border-white/10 font-mono text-[10px] text-slate-400"
                style={{ position: "relative" }}
              >
                {hourMarks.map((m) => {
                  const pct =
                    ((m - dayMeta.hours.openMin) /
                      (dayMeta.hours.closeMin - dayMeta.hours.openMin)) *
                    100;
                  return (
                    <span
                      key={m}
                      style={{ position: "absolute", left: `${pct}%`, transform: "translateX(-50%)" }}
                    >
                      {minutesToDot(m)}
                    </span>
                  );
                })}
              </div>

              {visibleGroups.map((group) => {
                const items = stations.filter((s) => s.type === group.type);
                return (
                  <div key={group.type} className="space-y-1.5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                      {group.title} ({items.length})
                    </p>
                    <div className="space-y-1.5">
                      {items.map((st) => {
                        const bars = stationIntervals.get(st.id) ?? [];
                        const span = dayMeta.hours.closeMin - dayMeta.hours.openMin;
                        return (
                          <div key={st.id} className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectStation(st.id);
                              }}
                              className="w-28 shrink-0 truncate text-left text-xs font-bold text-slate-200 hover:text-[#38BDF8]"
                            >
                              {st.name}
                            </button>
                            <div
                              className="h-7 flex-1 rounded-lg bg-emerald-500/12"
                              style={{ position: "relative", overflow: "hidden" }}
                            >
                              {bars.map((b, idx) => {
                                const leftPct = ((b.startMin - dayMeta.hours.openMin) / span) * 100;
                                const widthPct = ((b.endMin - b.startMin) / span) * 100;
                                return (
                                  <div
                                    key={idx}
                                    style={{
                                      position: "absolute",
                                      top: "4px",
                                      bottom: "4px",
                                      left: `${leftPct}%`,
                                      width: `${widthPct}%`,
                                    }}
                                    className={`flex items-center justify-center truncate rounded px-1.5 font-mono text-[10px] font-bold ${
                                      b.kind === "playing"
                                        ? "bg-amber-400 text-[#0B0F17]"
                                        : "bg-[#38BDF8] text-[#0B0F17]"
                                    }`}
                                    title={b.label}
                                  >
                                    {b.label}
                                  </div>
                                );
                              })}
                              {nowPct !== null && (
                                <div
                                  style={{
                                    position: "absolute",
                                    top: 0,
                                    bottom: 0,
                                    left: `${nowPct}%`,
                                    width: "2px",
                                  }}
                                  className="pointer-events-none bg-rose-500"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-6">
              {visibleGroups.map((group) => {
                const items = stations.filter((s) => s.type === group.type);
                return (
                  <div
                    key={group.type}
                    className="overflow-hidden rounded-2xl border border-white/10"
                  >
                    <div className="bg-white/[0.05] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#38BDF8]">
                      {group.title} ({items.length} Unit)
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left font-mono text-[11px]">
                        <thead>
                          <tr className="border-b border-white/10 bg-white/[0.02] text-slate-400">
                            <th className="sticky left-0 bg-[#11131A] px-3 py-2">
                              JAM
                            </th>
                            {items.map((st) => (
                              <th key={st.id} className="px-2.5 py-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onSelectStation(st.id);
                                  }}
                                  className="hover:text-[#38BDF8]"
                                >
                                  {st.name.replace("Reguler PS4 ", "").replace("VIP Room ", "")}
                                </button>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {halfHourRows.map((row) => (
                            <tr
                              key={row.startMin}
                              className="border-b border-white/5 last:border-b-0"
                            >
                              <td className="sticky left-0 bg-[#11131A] px-3 py-1.5 text-slate-300">
                                {minutesToDot(row.startMin)}–{minutesToDot(row.endMin)}
                              </td>
                              {items.map((st) => {
                                const bars = stationIntervals.get(st.id) ?? [];
                                const hit = bars.find(
                                  (b) => row.startMin < b.endMin && row.endMin > b.startMin
                                );
                                const cellState: SlotState = hit ? hit.kind : "free";
                                return (
                                  <td key={st.id} className="px-1.5 py-1 text-center">
                                    <span
                                      className={`inline-block w-full rounded py-0.5 text-[10px] font-bold ${
                                        cellState === "playing"
                                          ? "bg-amber-400/20 text-amber-300"
                                          : cellState === "booked"
                                            ? "bg-[#38BDF8]/20 text-sky-300"
                                            : "bg-emerald-500/10 text-emerald-300/80"
                                      }`}
                                    >
                                      {cellState === "playing"
                                        ? "Main"
                                        : cellState === "booked"
                                          ? "Booked"
                                          : "Kosong"}
                                    </span>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
