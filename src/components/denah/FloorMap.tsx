"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import FoldSend, { type FoldSendHandle } from "@/components/ui/FoldSend";
import { formatCountdown, formatRupiah } from "@/lib/domain/codes";
import { getWibParts, wibDateToMs } from "@/lib/domain/dateFormat";
import { getOperatingHoursForWib } from "@/lib/domain/schedule";
import { useVenue } from "@/lib/realtime/VenueProvider";
import type { StationComputedState } from "@/types/rentalin";

interface FloorMapProps {
  states: StationComputedState[];
  selectedStationId: string | null;
  highlightedStationIds?: Set<string> | null;
  onSelectStation: (stationId: string) => void;
  compact?: boolean;
  dayOffset?: number;
  onDayOffsetChange?: (offset: number) => void;
}

function getDayMeta(nowMs: number, offset: number) {
  const nowWib = getWibParts(nowMs);
  const nowMin = nowWib.minutesOfDay;

  const targetMs = nowMs + offset * 24 * 60 * 60 * 1000;
  const targetWib = getWibParts(targetMs);
  const start = wibDateToMs(targetWib.year, targetWib.month, targetWib.day, 0, 0);
  const end = start + 24 * 60 * 60 * 1000;
  const label = new Date(start).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Jakarta",
  });
  const hours = getOperatingHoursForWib(
    targetWib.year,
    targetWib.month,
    targetWib.day
  );
  const isClosed =
    end <= nowMs || (offset === 0 && nowMin > hours.closeMin - 60);
  return { offset, start, end, label, isClosed, hours };
}

function SeatGlyph({
  selected,
  full,
  fillRatio,
  label,
  sublabel,
  variant = "reguler",
  dimmed = false,
  onClick,
}: {
  selected: boolean;
  full: boolean;
  fillRatio: number;
  label: string;
  sublabel?: string;
  variant?: "reguler" | "board" | "vip";
  dimmed?: boolean;
  onClick: () => void;
}) {
  const partial = !full && fillRatio > 0;
  const fillPercent = Math.min(92, Math.max(18, Math.round(fillRatio * 100)));
  const isWide = variant !== "reguler";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}${full ? " (Penuh)" : selected ? " (Dipilih)" : partial ? " (Sebagian Terisi)" : " (Tersedia)"}`}
      className={`group relative flex flex-col items-center justify-center transition-all duration-200 select-none ${
        variant === "vip"
          ? "h-20 px-3"
          : variant === "board"
            ? "h-14 px-2 sm:h-16"
            : "h-13 w-full sm:h-15"
      }`}
      style={{ opacity: dimmed ? 0.22 : 1 }}
    >
      {/* Top TV / Screen Bar for Reguler & VIP */}
      {variant !== "board" && (
        <span
          aria-hidden="true"
          className={`mb-1 h-[3px] rounded-full transition-colors ${
            variant === "vip" ? "w-14" : "w-7 sm:w-8"
          } ${
            selected
              ? "bg-[#CFE9FF]"
              : full
                ? "bg-rose-400/75"
                : partial
                  ? "bg-amber-300/80"
                  : "bg-white/30 group-hover:bg-[#CFE9FF]/75"
          }`}
        />
      )}

      {/* Seat / Table Silhouette Body (not a plain rectangular card) */}
      <span
        className={`relative flex w-full flex-1 flex-col items-center justify-center overflow-hidden transition-all duration-200 ${
          variant === "board"
            ? "rounded-2xl"
            : variant === "vip"
              ? "rounded-t-2xl rounded-b-xl"
              : "rounded-t-[16px] rounded-b-lg"
        } ${
          selected
            ? "scale-[1.03] bg-[#CFE9FF] text-[#0B0F17]"
            : full
              ? "bg-rose-500/22 text-rose-200"
              : partial
                ? "bg-[#1A2030] text-amber-100"
                : "bg-[#182030] text-[#E2E8F0] group-hover:bg-[#222D44]"
        }`}
      >
        {/* Armrest notches for Reguler & VIP */}
        {variant !== "board" && (
          <>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full ${
                selected ? "bg-[#0B0F17]/20" : "bg-white/15"
              }`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-2 bottom-2 right-0 w-[3px] rounded-l-full ${
                selected ? "bg-[#0B0F17]/20" : "bg-white/15"
              }`}
            />
          </>
        )}

        {/* Rising yellow gradient fill for partial bookings */}
        {!selected && partial && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-500"
            style={{
              height: `${fillPercent}%`,
              background:
                "linear-gradient(to top, rgba(245, 158, 11, 0.58) 0%, rgba(251, 191, 36, 0.28) 65%, rgba(251, 191, 36, 0.04) 100%)",
            }}
          />
        )}

        {selected ? (
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="relative z-10"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        ) : full ? (
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
            className="relative z-10 text-rose-300"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        ) : null}

        <span
          className={`relative z-10 font-mono font-bold leading-tight ${
            isWide ? "text-xs" : "text-[11px] sm:text-xs"
          } ${selected || full ? "mt-0.5" : ""}`}
        >
          {label}
        </span>
        {sublabel && (
          <span
            className={`relative z-10 text-[10px] font-medium leading-none ${
              selected
                ? "text-[#0B0F17]/75"
                : full
                  ? "text-rose-200/80"
                  : "text-white/60"
            }`}
          >
            {sublabel}
          </span>
        )}
      </span>
    </button>
  );
}

export function FloorMap({
  states,
  selectedStationId,
  highlightedStationIds = null,
  onSelectStation,
  compact = false,
  dayOffset: controlledDayOffset,
  onDayOffsetChange,
}: FloorMapProps) {
  const { bookings, sessions, nowMs } = useVenue();
  const reduceMotion = useReducedMotion();
  const [floor, setFloor] = useState<1 | 2>(1);
  const [internalDayOffset, setInternalDayOffset] = useState(0);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const foldSendRef = useRef<FoldSendHandle | null>(null);

  const dayOffset = controlledDayOffset ?? internalDayOffset;
  const setDayOffset = (next: number) => {
    setInternalDayOffset(next);
    onDayOffsetChange?.(next);
  };

  const days = useMemo(
    () => [0, 1, 2, 3].map((offset) => getDayMeta(nowMs, offset)),
    [nowMs]
  );
  const activeDay = days[dayOffset] ?? days[0];

  // Compute occupancy fill ratio (0..1) and whether the selected day is 100% full
  const occupancyByStation = useMemo(() => {
    const map = new Map<string, { fillRatio: number; full: boolean }>();

    for (const st of states) {
      if (!st.station.is_active) {
        map.set(st.station.id, { fillRatio: 1, full: true });
        continue;
      }

      const rawBusy: { start: number; end: number }[] = [];

      if (dayOffset === 0 && st.session && !st.session.closed_at) {
        const sEnd = Date.parse(st.session.ends_at);
        if (sEnd > nowMs) {
          rawBusy.push({ start: Date.parse(st.session.started_at), end: sEnd });
        }
      }

      for (const s of sessions) {
        if (dayOffset !== 0 || s.station_id !== st.station.id || s.closed_at) {
          continue;
        }
        const sEnd = Date.parse(s.ends_at);
        if (sEnd > nowMs) {
          rawBusy.push({ start: Date.parse(s.started_at), end: sEnd });
        }
      }

      for (const b of bookings) {
        if (b.station_id !== st.station.id) continue;
        const active =
          b.status === "confirmed" ||
          b.status === "checked_in" ||
          (b.status === "pending" &&
            (!b.expires_at || Date.parse(b.expires_at) > nowMs));
        if (!active) continue;
        rawBusy.push({ start: Date.parse(b.start_at), end: Date.parse(b.end_at) });
      }

      const { openMin, closeMin } = activeDay.hours;
      const effectiveMin =
        dayOffset === 0
          ? Math.min(closeMin, Math.max(openMin, getWibParts(nowMs).minutesOfDay))
          : openMin;

      const busyMin: { start: number; end: number }[] = [];
      for (const iv of rawBusy) {
        if (iv.end <= activeDay.start || iv.start >= activeDay.end) continue;
        const clampedStart = Math.max(iv.start, activeDay.start);
        const clampedEnd = Math.min(iv.end, activeDay.end);
        const sMin = Math.max(
          effectiveMin,
          Math.round((clampedStart - activeDay.start) / 60000)
        );
        const eMin = Math.min(
          closeMin,
          Math.round((clampedEnd - activeDay.start) / 60000)
        );
        if (eMin > sMin) {
          busyMin.push({ start: sMin, end: eMin });
        }
      }

      busyMin.sort((a, b) => a.start - b.start);
      const merged: { start: number; end: number }[] = [];
      for (const b of busyMin) {
        const last = merged[merged.length - 1];
        if (last && b.start <= last.end) {
          last.end = Math.max(last.end, b.end);
        } else {
          merged.push({ ...b });
        }
      }

      let bookedMinutes = 0;
      let hasFreeSlot = false;
      let cursor = effectiveMin;
      for (const m of merged) {
        if (m.start - cursor >= 60) hasFreeSlot = true;
        bookedMinutes += m.end - m.start;
        cursor = Math.max(cursor, m.end);
      }
      if (closeMin - cursor >= 60) hasFreeSlot = true;

      const remainingWindow = Math.max(1, closeMin - effectiveMin);
      const fillRatio = Math.min(1, bookedMinutes / remainingWindow);
      const full = !hasFreeSlot || fillRatio >= 0.98;
      map.set(st.station.id, { fillRatio, full });
    }

    return map;
  }, [states, bookings, sessions, nowMs, dayOffset, activeDay.start, activeDay.end, activeDay.hours]);

  const activeId = selectedStationId ?? previewId;
  const activeIdRef = useRef<string | null>(activeId);
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);
  const activeState = states.find((s) => s.station.id === activeId) ?? null;

  const floor1States = states.filter((s) => s.station.floor === 1);
  const floor2States = states.filter((s) => s.station.floor === 2);

  const regulerStates = floor1States.filter((s) => s.station.type === "reguler");
  const boardStates = floor1States.filter((s) => s.station.type === "board");
  const vipStates = floor2States.filter((s) => s.station.type === "vip");

  const floor1Available = floor1States.filter(
    (s) => !(occupancyByStation.get(s.station.id)?.full ?? false)
  ).length;
  const floor2Available = floor2States.filter(
    (s) => !(occupancyByStation.get(s.station.id)?.full ?? false)
  ).length;

  const handleSeatClick = (st: StationComputedState) => {
    if (previewId === st.station.id) {
      foldSendRef.current?.trigger();
      return;
    }
    setPreviewId(st.station.id);
  };

  const isDimmed = (id: string) =>
    highlightedStationIds !== null && !highlightedStationIds.has(id);

  return (
    <LazyMotion features={domAnimation}>
      <div className="w-full overflow-hidden px-1 py-3 text-[#F8FAFC] sm:px-0 sm:py-2">
        {/* Day Picker (Tanggal + 3 Hari ke Depan, coret jika sudah lewat) */}
        <div className="mb-5 grid grid-cols-4 gap-2 sm:inline-flex sm:gap-2">
          {days.map((d) => {
            const active = d.offset === dayOffset;
            return (
              <button
                key={d.offset}
                type="button"
                disabled={d.isClosed}
                onClick={() => {
                  if (!d.isClosed) setDayOffset(d.offset);
                }}
                className={`rounded-xl px-2 py-2 text-center text-xs font-bold transition-colors sm:px-3.5 ${
                  d.isClosed
                    ? "cursor-not-allowed bg-[#121722]/60 text-slate-600 line-through"
                    : active
                      ? "bg-[#38BDF8] text-[#0B0F17]"
                      : "bg-[#121722] text-slate-400 hover:text-white"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>

        {/* Header + Floor Switcher */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <h3 className="font-display text-xl leading-tight sm:text-3xl">
              Pilih tempat dudukmu.
            </h3>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {floor === 1
                ? `Lantai 1 · ${regulerStates.length} Unit Reguler PS4 & ${boardStates.length} Meja Board Game`
                : `Lantai 2 · ${vipStates.length} Ruang VIP Privat PS5`}
            </p>
          </div>

          <div className="flex w-full rounded-2xl border border-white/10 bg-[#121722] p-1 sm:inline-flex sm:w-auto">
            <button
              type="button"
              onClick={() => setFloor(1)}
              className={`flex-1 rounded-xl px-3 py-2 text-center text-xs font-bold transition-colors sm:flex-initial sm:px-3.5 ${
                floor === 1
                  ? "bg-[#CFE9FF] text-[#0B0F17]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Lantai 1 ({floor1Available})
            </button>
            <button
              type="button"
              onClick={() => setFloor(2)}
              className={`flex-1 rounded-xl px-3 py-2 text-center text-xs font-bold transition-colors sm:flex-initial sm:px-3.5 ${
                floor === 2
                  ? "bg-[#CFE9FF] text-[#0B0F17]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Lantai 2 · VIP ({floor2Available})
            </button>
          </div>
        </div>

        {/* Separate Entrance & Cashier Architectural Markers */}
        <div className="mx-auto mt-7 flex max-w-xl items-center justify-between gap-3 text-slate-400">
          <div className="flex items-center gap-1.5">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {floor === 1 ? (
                <>
                  <path d="M13 4h3a2 2 0 0 1 2 2v14" />
                  <path d="M2 20h3" />
                  <path d="M13 20h9" />
                  <path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z" />
                </>
              ) : (
                <path d="M4 20h4v-4h4v-4h4V8h4" />
              )}
            </svg>
            <span className="font-mono text-[11px] font-semibold">
              {floor === 1 ? "Pintu Masuk" : "Tangga VIP"}
            </span>
          </div>

          <span className="h-px flex-1 bg-white/10" />

          <div className="flex items-center gap-1.5">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="7" width="18" height="10" rx="2" />
              <path d="M7 17v3M17 17v3" />
            </svg>
            <span className="font-mono text-[11px] font-semibold">
              {floor === 1 ? "Meja Kasir" : "Lounge VIP"}
            </span>
          </div>
        </div>

        {/* Seat / Booth Map with Lightweight 60fps Transition */}
        <m.div
          key={`${floor}-${dayOffset}`}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0.15 : 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {floor === 1 ? (
            <div className="mx-auto mt-6 max-w-xl space-y-8">
              {/* 10 Reguler PS4 (2 rows of 5) */}
              <div>
                <div className="mb-3.5 flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span>Reguler PS4</span>
                  <span className="font-mono">Rp 8.000/jam</span>
                </div>
                <div className="space-y-3.5 sm:space-y-3">
                  {[0, 5].map((startIdx, rowIdx) => (
                    <div key={startIdx} className="flex items-center gap-2.5 sm:gap-3.5">
                      <span className="w-3 shrink-0 font-mono text-xs font-bold text-slate-400 sm:w-4">
                        {rowIdx === 0 ? "A" : "B"}
                      </span>
                      <div className="grid min-w-0 flex-1 grid-cols-5 gap-2 sm:gap-3">
                        {regulerStates.slice(startIdx, startIdx + 5).map((st, colIdx) => {
                          const occ = occupancyByStation.get(st.station.id);
                          return (
                            <SeatGlyph
                              key={st.station.id}
                              label={`#${startIdx + colIdx + 1}`}
                              selected={activeId === st.station.id}
                              full={occ?.full ?? false}
                              fillRatio={occ?.fillRatio ?? 0}
                              dimmed={isDimmed(st.station.id)}
                              onClick={() => handleSeatClick(st)}
                            />
                          );
                        })}
                      </div>
                      <span className="w-3 shrink-0 text-right font-mono text-xs font-bold text-slate-400 sm:w-4">
                        {rowIdx === 0 ? "A" : "B"}
                      </span>
                    </div>
                  ))}
                  {/* Column numbers 1..5 */}
                  <div className="flex items-center gap-2.5 pt-1 sm:gap-3.5">
                    <span className="w-3 shrink-0 sm:w-4" />
                    <div className="grid min-w-0 flex-1 grid-cols-5 gap-2 text-center font-mono text-xs text-slate-400 sm:gap-3">
                      <span>1</span>
                      <span>2</span>
                      <span>3</span>
                      <span>4</span>
                      <span>5</span>
                    </div>
                    <span className="w-3 shrink-0 sm:w-4" />
                  </div>
                </div>
              </div>

              {/* 6 Board Game Tables (2 rows of 3) */}
              <div className="border-t border-white/10 pt-7">
                <div className="mb-4 flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span>Area Board Game · Meja Besar</span>
                  <span className="font-mono">Rp 15.000/meja/jam</span>
                </div>
                <div className="space-y-5 sm:space-y-4">
                  {[0, 3].map((startIdx, rowIdx) => (
                    <div key={startIdx} className="flex items-center gap-2.5 sm:gap-3.5">
                      <span className="w-3 shrink-0 font-mono text-xs font-bold text-slate-400 sm:w-4">
                        {rowIdx === 0 ? "C" : "D"}
                      </span>
                      <div className="grid min-w-0 flex-1 grid-cols-3 gap-2.5 sm:gap-3.5">
                        {boardStates.slice(startIdx, startIdx + 3).map((st) => {
                          const occ = occupancyByStation.get(st.station.id);
                          return (
                            <SeatGlyph
                              key={st.station.id}
                              variant="board"
                              label={st.station.name.replace("Meja Board ", "Meja ")}
                              selected={activeId === st.station.id}
                              full={occ?.full ?? false}
                              fillRatio={occ?.fillRatio ?? 0}
                              dimmed={isDimmed(st.station.id)}
                              onClick={() => handleSeatClick(st)}
                            />
                          );
                        })}
                      </div>
                      <span className="w-3 shrink-0 text-right font-mono text-xs font-bold text-slate-400 sm:w-4">
                        {rowIdx === 0 ? "C" : "D"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Lantai 2: 4 Private VIP Rooms (2x2) */
            <div className="mx-auto mt-6 max-w-xl">
              <div className="mb-3.5 flex items-center justify-between text-xs font-semibold text-slate-300">
                <span>4 Ruang VIP Privat · PS5 & Sofa AC</span>
                <span className="font-mono">Rp 20.000/jam</span>
              </div>
              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                {vipStates.map((st) => {
                  const occ = occupancyByStation.get(st.station.id);
                  const hasGtaVi =
                    st.station.id === "st-15" ||
                    st.station.id === "st-16" ||
                    st.station.slug === "st-15" ||
                    st.station.slug === "st-16";
                  return (
                    <SeatGlyph
                      key={st.station.id}
                      variant="vip"
                      label={st.station.name}
                      sublabel={hasGtaVi ? "PS5 · GTA VI" : "PS5"}
                      selected={activeId === st.station.id}
                      full={occ?.full ?? false}
                      fillRatio={occ?.fillRatio ?? 0}
                      dimmed={isDimmed(st.station.id)}
                      onClick={() => handleSeatClick(st)}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </m.div>

        {/* Clean Availability Legend */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 border-t border-white/10 pt-5 text-xs text-slate-300 sm:gap-6">
          <span className="flex items-center gap-2">
            <span className="inline-block h-4 w-4 rounded border border-white/15 bg-[#1A2232]" />
            Tersedia
          </span>
          <span className="flex items-center gap-2">
            <span
              className="inline-block h-4 w-4 rounded border border-amber-400/50"
              style={{
                background:
                  "linear-gradient(to top, rgba(245, 158, 11, 0.75) 0%, rgba(251, 191, 36, 0.2) 100%)",
              }}
            />
            Sebagian Terisi
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-rose-500/60 bg-rose-500/20 text-[10px] text-rose-300">
              ✕
            </span>
            Penuh
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#CFE9FF] text-[10px] font-bold text-[#0B0F17]">
              ✓
            </span>
            Dipilih
          </span>
        </div>

        {/* Bottom Selection Row (tanpa card, tombol FoldSend untuk Lanjut ke Booking) */}
        <div className="mt-6 border-t border-white/10 pt-5 pb-20 sm:pb-0">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              {activeState ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg text-white">
                      {activeState.station.name}
                    </span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-300">
                      {activeState.station.console ?? "Board"} · Lantai{" "}
                      {activeState.station.floor}
                    </span>
                  </div>
                  <LiveSelectedSubtitle
                    state={activeState}
                    full={occupancyByStation.get(activeState.station.id)?.full ?? false}
                    dayLabel={activeDay.label}
                  />
                </>
              ) : (
                <>
                  <p className="font-display text-base text-white">
                    Belum ada meja dipilih
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {compact
                      ? "Ketuk salah satu kursi atau meja di atas untuk melihat detail & booking."
                      : "Ketuk meja untuk memilih, lalu tekan Lanjut ke Booking."}
                  </p>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              {activeState && (
                <span className="font-mono text-lg font-bold text-white">
                  {formatRupiah(activeState.station.price_per_hour)}
                  <span className="text-xs font-normal text-slate-400">
                    /jam
                  </span>
                </span>
              )}
              <FoldSend
                ref={foldSendRef}
                label="Lanjut ke Booking"
                pendingLabel="Membuka"
                successLabel="Siap"
                background="#CFE9FF"
                color="#0B0F17"
                successColor="#059669"
                width={168}
                height={38}
                radius={19}
                foldDuration={180}
                flightDuration={220}
                resetDelay={350}
                disabled={!activeState}
                onSend={async () => {}}
                onSuccess={() => {
                  const id = activeIdRef.current;
                  if (id) onSelectStation(id);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </LazyMotion>
  );
}

function LiveSelectedSubtitle({
  state,
  full,
  dayLabel,
}: {
  state: StationComputedState;
  full: boolean;
  dayLabel: string;
}) {
  if (full) {
    return (
      <p className="mt-0.5 text-xs font-semibold text-rose-400">
        Semua jam di {dayLabel} sudah penuh · cek hari lain di atas
      </p>
    );
  }
  if (state.remainingMs && state.remainingMs > 0) {
    return (
      <p className="mt-0.5 font-mono text-xs text-amber-300">
        Sedang main · sisa {formatCountdown(state.remainingMs)} ({dayLabel})
      </p>
    );
  }
  return (
    <p className="mt-0.5 text-xs text-emerald-300">
      Tersedia pada {dayLabel} · Dapat dipesan
    </p>
  );
}
