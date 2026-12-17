"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AuthModal } from "@/components/auth/AuthModal";
import { formatCountdown, formatRupiah } from "@/lib/domain/codes";
import { getWibParts, wibDateToMs } from "@/lib/domain/dateFormat";
import { STATUS_META } from "@/lib/domain/stationStatus";
import { useVenue, useVenueClock } from "@/lib/realtime/VenueProvider";
import type { StationComputedState } from "@/types/rentalin";

interface StationSheetProps {
  state: StationComputedState | null;
  slotStartMs: number;
  onClose: () => void;
}

const MIN_MINUTES = 10 * 60 + 20; // 10:20
const MAX_MINUTES = 21 * 60; // 21:00

function minutesToHHMM(totalMin: number): string {
  const clamped = Math.max(MIN_MINUTES, Math.min(MAX_MINUTES, Math.round(totalMin)));
  const h = String(Math.floor(clamped / 60)).padStart(2, "0");
  const m = String(clamped % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function minutesToDot(totalMin: number): string {
  const clamped = Math.max(MIN_MINUTES, Math.min(MAX_MINUTES, Math.round(totalMin)));
  const h = String(Math.floor(clamped / 60)).padStart(2, "0");
  const m = String(clamped % 60).padStart(2, "0");
  return `${h}.${m}`;
}

function parseTimeToMinutes(raw: string): number | null {
  const s = raw.trim().replace(".", ":");
  const colonMatch = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (colonMatch) {
    const h = Number(colonMatch[1]);
    const min = Number(colonMatch[2]);
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) return h * 60 + min;
    return null;
  }
  const fourDigit = /^(\d{2})(\d{2})$/.exec(s);
  if (fourDigit) {
    const h = Number(fourDigit[1]);
    const min = Number(fourDigit[2]);
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) return h * 60 + min;
    return null;
  }
  const twoDigit = /^(\d{2})$/.exec(s);
  if (twoDigit) {
    const h = Number(twoDigit[1]);
    if (h >= 0 && h <= 23) return h * 60;
  }
  return null;
}

function formatDurationId(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0 && m > 0) return `${h} jam ${m} menit`;
  if (h > 0) return `${h} jam`;
  return `${m} menit`;
}

function formatClock(ms: number): string {
  return new Date(ms).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function StationSheet({
  state,
  slotStartMs,
  onClose,
}: StationSheetProps) {
  const router = useRouter();
  const {
    games,
    stationGamesMap,
    bookings,
    createBooking,
    currentUser,
  } = useVenue();
  const nowMs = useVenueClock();
  const [timeDraft, setTimeDraft] = useState<{
    key: string;
    start: string;
    end: string;
  } | null>(null);
  const partySize = 1;
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showAllGames, setShowAllGames] = useState(false);
  const [sheetHeightState, setSheetHeightState] = useState<{ stationId: string; vh: number }>({
    stationId: "",
    vh: 48,
  });
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const dragStartYRef = useRef<number | null>(null);
  const dragStartVhRef = useRef<number>(48);

  const stationId = state?.station.id ?? "";
  const sheetHeightVh = sheetHeightState.stationId === stationId ? sheetHeightState.vh : 48;
  const session = state?.session ?? null;

  const busyIntervals = useMemo(() => {
    if (!stationId) return [];
    const list: { start: number; end: number }[] = [];
    if (session && !session.closed_at) {
      const sEnd = Date.parse(session.ends_at);
      if (sEnd > nowMs) {
        list.push({ start: Date.parse(session.started_at), end: sEnd });
      }
    }
    for (const b of bookings) {
      if (b.station_id !== stationId) continue;
      const active =
        b.status === "confirmed" ||
        b.status === "checked_in" ||
        (b.status === "pending" &&
          (!b.expires_at || Date.parse(b.expires_at) > nowMs));
      if (!active) continue;
      list.push({ start: Date.parse(b.start_at), end: Date.parse(b.end_at) });
    }
    return list.sort((a, b) => a.start - b.start);
  }, [stationId, session, bookings, nowMs]);

  const nowWib = useMemo(() => getWibParts(nowMs), [nowMs]);
  const selectedWib = useMemo(() => getWibParts(slotStartMs), [slotStartMs]);
  const isTodayWib = selectedWib.dateKey === nowWib.dateKey;
  const effectiveMinMinutes = isTodayWib
    ? Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, nowWib.minutesOfDay))
    : MIN_MINUTES;

  const selectedDayLabel = useMemo(() => {
    if (isTodayWib) return "Hari Ini";
    return new Date(slotStartMs).toLocaleDateString("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "Asia/Jakarta",
    });
  }, [isTodayWib, slotStartMs]);

  const daySegments = useMemo(() => {
    const dayStartMs = wibDateToMs(
      selectedWib.year,
      selectedWib.month,
      selectedWib.day,
      0,
      0
    );
    const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000;

    const busyMin: { start: number; end: number }[] = [];
    for (const iv of busyIntervals) {
      if (iv.end <= dayStartMs || iv.start >= dayEndMs) continue;
      const clampedStart = Math.max(iv.start, dayStartMs);
      const clampedEnd = Math.min(iv.end, dayEndMs);
      const sWib = getWibParts(clampedStart);
      const eWib = getWibParts(clampedEnd);
      const sMin = Math.max(effectiveMinMinutes, sWib.minutesOfDay);
      const eMin = Math.min(MAX_MINUTES, eWib.minutesOfDay);
      if (eMin > sMin) {
        const last = busyMin[busyMin.length - 1];
        if (last && sMin <= last.end) {
          last.end = Math.max(last.end, eMin);
        } else {
          busyMin.push({ start: sMin, end: eMin });
        }
      }
    }

    const segments: {
      type: "past" | "free" | "busy";
      startMin: number;
      endMin: number;
    }[] = [];
    if (effectiveMinMinutes > MIN_MINUTES) {
      segments.push({
        type: "past",
        startMin: MIN_MINUTES,
        endMin: effectiveMinMinutes,
      });
    }
    let cursor = effectiveMinMinutes;
    for (const b of busyMin) {
      if (b.start > cursor) {
        segments.push({ type: "free", startMin: cursor, endMin: b.start });
      }
      segments.push({ type: "busy", startMin: b.start, endMin: b.end });
      cursor = Math.max(cursor, b.end);
    }
    if (cursor < MAX_MINUTES) {
      segments.push({ type: "free", startMin: cursor, endMin: MAX_MINUTES });
    }
    return segments;
  }, [busyIntervals, selectedWib, effectiveMinMinutes]);

  const hasAnyFreeSlot = useMemo(
    () =>
      daySegments.some(
        (seg) => seg.type === "free" && seg.endMin - seg.startMin >= 15
      ),
    [daySegments]
  );

  const draftKey = `${stationId}-${selectedWib.dateKey}`;
  const defaultSlot = useMemo(() => {
    const firstFree = daySegments.find(
      (seg) => seg.type === "free" && seg.endMin - seg.startMin >= 15
    );
    const s = firstFree ? firstFree.startMin : effectiveMinMinutes;
    const e = firstFree
      ? Math.min(firstFree.endMin, s + 60)
      : Math.min(MAX_MINUTES, s + 60);
    return { start: minutesToHHMM(s), end: minutesToHHMM(e) };
  }, [daySegments, effectiveMinMinutes]);

  const startTimeStr =
    timeDraft?.key === draftKey ? timeDraft.start : defaultSlot.start;
  const endTimeStr =
    timeDraft?.key === draftKey ? timeDraft.end : defaultSlot.end;

  const setStartTimeStr = (val: string) =>
    setTimeDraft({ key: draftKey, start: val, end: endTimeStr });
  const setEndTimeStr = (val: string) =>
    setTimeDraft({ key: draftKey, start: startTimeStr, end: val });

  const timeEval = useMemo(() => {
    const startMin = parseTimeToMinutes(startTimeStr);
    const endMin = parseTimeToMinutes(endTimeStr);
    if (startMin === null || endMin === null) {
      return {
        valid: false,
        error: "Format jam tidak valid.",
        startMs: 0,
        endMs: 0,
        durationMin: 0,
      };
    }
    if (startMin < MIN_MINUTES || endMin > MAX_MINUTES) {
      return {
        valid: false,
        error: "Jam booking tersedia mulai 10.20 hingga maksimal 21.00 WIB.",
        startMs: 0,
        endMs: 0,
        durationMin: 0,
      };
    }
    if (isTodayWib && startMin < effectiveMinMinutes) {
      return {
        valid: false,
        error: `Jam mulai minimal ${minutesToDot(effectiveMinMinutes)} WIB (jam sebelumnya sudah lewat).`,
        startMs: 0,
        endMs: 0,
        durationMin: 0,
      };
    }
    if (endMin <= startMin) {
      return {
        valid: false,
        error: "Jam selesai harus lebih besar dari jam mulai.",
        startMs: 0,
        endMs: 0,
        durationMin: 0,
      };
    }
    const durationMin = endMin - startMin;
    if (durationMin < 15) {
      return {
        valid: false,
        error: "Minimal durasi bermain adalah 15 menit.",
        startMs: 0,
        endMs: 0,
        durationMin: 0,
      };
    }

    const startMs = wibDateToMs(
      selectedWib.year,
      selectedWib.month,
      selectedWib.day,
      Math.floor(startMin / 60),
      startMin % 60
    );
    const endMs = wibDateToMs(
      selectedWib.year,
      selectedWib.month,
      selectedWib.day,
      Math.floor(endMin / 60),
      endMin % 60
    );
    const conflict = busyIntervals.some(
      (iv) => startMs < iv.end && endMs > iv.start
    );

    if (conflict) {
      return {
        valid: false,
        error: "Meja sudah terisi pada rentang jam tersebut.",
        startMs,
        endMs,
        durationMin,
      };
    }

    return { valid: true, error: null, startMs, endMs, durationMin };
  }, [
    startTimeStr,
    endTimeStr,
    selectedWib,
    isTodayWib,
    effectiveMinMinutes,
    busyIntervals,
  ]);

  const isOpen = state !== null;
  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!state || typeof document === "undefined") return null;

  const { station, status } = state;
  const liveTargetIso =
    state.hold && !state.hold.claimed
      ? state.hold.expires_at
      : session && !session.closed_at
        ? session.ends_at
        : null;
  const remainingMs = liveTargetIso
    ? Math.max(0, Date.parse(liveTargetIso) - nowMs)
    : state.remainingMs;
  const meta = STATUS_META[status];
  const installedIds = stationGamesMap[station.id] ?? [];
  const installedGames = games.filter((g) => installedIds.includes(g.id));

  const latestBusyEnd =
    busyIntervals.length > 0
      ? Math.max(...busyIntervals.map((b) => b.end))
      : null;

  const computedPrice = timeEval.valid
    ? Math.round((station.price_per_hour / 60) * timeEval.durationMin)
    : 0;

  const proceedBooking = async (identity?: { nickname: string; phone: string }) => {
    if (submitting) return;
    if (!timeEval.valid) {
      setFeedback(timeEval.error ?? "Periksa kembali jam main Anda.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createBooking({
        stationId: station.id,
        startMs: timeEval.startMs,
        hours: timeEval.durationMin / 60,
        endMs: timeEval.endMs,
        gameId: null,
        partySize,
        customerName: identity?.nickname ?? currentUser.nickname,
        customerPhone: identity?.phone ?? currentUser.phone,
      });
      if (!res.ok || !res.booking) {
        setFeedback(res.error ?? "Gagal memesan meja.");
        return;
      }
      router.push(`/booking/${res.booking.code}`);
    } finally {
      setSubmitting(false);
    }
  };

  const needsGuestIdentity =
    currentUser.provider !== "email" &&
    (!currentUser.phone || currentUser.nickname === "Pemain Tamu");

  const handleBook = () => {
    if (!timeEval.valid) {
      setFeedback(timeEval.error ?? "Periksa kembali jam main Anda.");
      return;
    }
    if (needsGuestIdentity) {
      setShowAuthModal(true);
      return;
    }
    void proceedBooking();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex cursor-pointer items-end justify-center bg-black/70 backdrop-blur-sm md:items-center md:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Detail ${station.name}`}
        onClick={(e) => e.stopPropagation()}
        style={{ "--sheet-h": `${sheetHeightVh}dvh` } as React.CSSProperties}
        className={`animate-sheet-up max-h-[var(--sheet-h)] w-full max-w-lg cursor-default overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0F131C] p-5 text-[#F8FAFC] shadow-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:p-6 md:max-h-none md:overflow-visible md:rounded-3xl ${
          isDraggingSheet ? "" : "transition-[max-height] duration-200 ease-out"
        }`}
      >
        {/* Freely Draggable Handle on Mobile (starts at 48dvh, drag 18..90dvh) */}
        <div
          className="-mx-5 -mt-5 mb-2 flex cursor-grab touch-none justify-center px-5 pt-3 pb-3 select-none active:cursor-grabbing md:hidden"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragStartYRef.current = e.clientY;
            dragStartVhRef.current = sheetHeightVh;
            setIsDraggingSheet(true);
          }}
          onPointerMove={(e) => {
            if (dragStartYRef.current === null) return;
            const dy = e.clientY - dragStartYRef.current;
            const deltaVh = (dy / window.innerHeight) * 100;
            const nextVh = Math.max(18, Math.min(90, dragStartVhRef.current - deltaVh));
            setSheetHeightState({ stationId, vh: Math.round(nextVh * 10) / 10 });
          }}
          onPointerUp={(e) => {
            if (dragStartYRef.current === null) return;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            dragStartYRef.current = null;
            setIsDraggingSheet(false);
            if (sheetHeightVh < 25) {
              setSheetHeightState({ stationId, vh: 48 });
              onClose();
            }
          }}
          onPointerCancel={() => {
            dragStartYRef.current = null;
            setIsDraggingSheet(false);
          }}
          aria-label="Tarik untuk mengubah tinggi panel"
        >
          <span className="h-1.5 w-14 rounded-full bg-white/35" />
        </div>

        {/* Clean Header with Inline Price */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: !hasAnyFreeSlot
                    ? "rgba(244, 63, 94, 0.2)"
                    : meta.colorVar,
                  color: !hasAnyFreeSlot
                    ? "#FDA4AF"
                    : meta.textDark || status === "kosong"
                      ? "#0B0C10"
                      : "#F5F6FA",
                }}
              >
                {!hasAnyFreeSlot ? "Penuh" : meta.label}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Lantai {station.floor} · {station.console ?? "Board Game"}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-3">
              <h3 className="font-display text-2xl text-white">
                {station.name}
              </h3>
              <span className="font-mono text-sm font-bold text-[#CFE9FF]">
                {formatRupiah(station.price_per_hour)}
                <span className="text-xs font-normal text-slate-400">/jam</span>
              </span>
            </div>
            {remainingMs ? (
              <p className="mt-1 font-mono text-xs font-semibold text-rose-400">
                Main sampai {latestBusyEnd ? formatClock(latestBusyEnd) : ""} ·{" "}
                Sisa {formatCountdown(remainingMs)}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail meja"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-xs font-bold text-slate-400 transition-colors hover:bg-white/15 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Installed Games + 9:16 Cover Strip with +N indicator */}
        <div className="mt-4 border-t border-white/10 pt-3.5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Game Tersedia ({installedGames.length})
            </p>
            {installedGames.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllGames((prev) => !prev)}
                className="text-[11px] font-semibold text-[#38BDF8] hover:underline"
              >
                {showAllGames ? "Tutup daftar" : "Lihat semua"}
              </button>
            )}
          </div>
          {installedGames.length > 0 && (
            <div className="mt-2 grid grid-cols-5 gap-2">
              {installedGames.slice(0, 5).map((g, idx) => {
                const isLastMore = idx === 4 && installedGames.length > 5;
                const remainingCount = installedGames.length - 4;
                if (isLastMore) {
                  return (
                    <button
                      key={`cover-${g.id}`}
                      type="button"
                      onClick={() => setShowAllGames((prev) => !prev)}
                      className="relative overflow-hidden rounded-lg border border-white/15 bg-white/[0.04]"
                      title={`+${remainingCount} game lainnya`}
                    >
                      <div className="relative aspect-[9/16] w-full">
                        <Image
                          src={g.cover_url}
                          alt={g.title}
                          fill
                          sizes="80px"
                          className="object-cover opacity-35"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/50 font-mono text-sm font-extrabold text-white">
                          +{remainingCount}
                        </span>
                      </div>
                    </button>
                  );
                }
                return (
                  <div
                    key={`cover-${g.id}`}
                    className="overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]"
                    title={g.title}
                  >
                    <div className="relative aspect-[9/16] w-full">
                      <Image
                        src={g.cover_url}
                        alt={g.title}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {showAllGames && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {installedGames.map((g) => (
                <span
                  key={g.id}
                  className="rounded-lg bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-slate-200"
                >
                  {g.title}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Custom Start/End Time (10.20 - 21.00) & Party Size */}
        {status !== "perawatan" && (
          <div className="mt-5 space-y-4 border-t border-white/10 pt-4">
            {/* Jadwal Terisi vs Kosong Hari Ini */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold uppercase tracking-wider text-slate-400">
                  Jadwal Meja · {selectedDayLabel}
                </span>
                <span className="flex items-center gap-3 text-[10px] font-semibold">
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Kosong
                  </span>
                  <span className="inline-flex items-center gap-1 text-rose-300">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    Terisi
                  </span>
                </span>
              </div>

              {/* Timeline Strip 10.20 - 21.00 */}
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                {daySegments.map((seg, i) => {
                  const pct =
                    ((seg.endMin - seg.startMin) /
                      (MAX_MINUTES - MIN_MINUTES)) *
                    100;
                  return (
                    <div
                      key={`${seg.type}-${i}`}
                      style={{ width: `${pct}%` }}
                      className={
                        seg.type === "past"
                          ? "bg-white/10"
                          : seg.type === "busy"
                            ? "bg-rose-500/85"
                            : "bg-emerald-400/80"
                      }
                      title={`${seg.type === "past" ? "Sudah lewat" : seg.type === "busy" ? "Terisi" : "Kosong"} ${minutesToDot(seg.startMin)}–${minutesToDot(seg.endMin)}`}
                    />
                  );
                })}
              </div>
              <div className="flex justify-between font-mono text-[10px] text-slate-500">
                <span>10.20</span>
                <span>15.40</span>
                <span>21.00</span>
              </div>

              {/* Explicit Clickable Free Slots & Busy Slots */}
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {daySegments.map((seg, i) => {
                  if (seg.type === "past") return null;
                  const dur = seg.endMin - seg.startMin;
                  if (seg.type === "busy") {
                    return (
                      <span
                        key={`b-${i}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-rose-300"
                      >
                        Terisi {minutesToDot(seg.startMin)}–
                        {minutesToDot(seg.endMin)}
                      </span>
                    );
                  }
                  if (dur < 15) return null;
                  return (
                    <button
                      key={`f-${i}`}
                      type="button"
                      onClick={() => {
                        const pickStart = seg.startMin;
                        const pickEnd = Math.min(seg.endMin, pickStart + 60);
                        setTimeDraft({
                          key: draftKey,
                          start: minutesToHHMM(pickStart),
                          end: minutesToHHMM(pickEnd),
                        });
                        setFeedback(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-400/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-400/25"
                    >
                      Kosong {minutesToDot(seg.startMin)}–
                      {minutesToDot(seg.endMin)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Jam Main ({minutesToDot(effectiveMinMinutes)} – 21.00 WIB)
                </label>
                {timeEval.durationMin > 0 && (
                  <span className="font-mono text-xs font-bold text-[#38BDF8]">
                    Durasi: {formatDurationId(timeEval.durationMin)}
                  </span>
                )}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-medium text-slate-400">
                    Dari Jam (24 jam)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="14:10"
                    value={startTimeStr}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/[^0-9:.]/g, "");
                      setStartTimeStr(clean);
                      setFeedback(null);
                    }}
                    onBlur={() => {
                      const m = parseTimeToMinutes(startTimeStr);
                      if (m !== null) {
                        const h = String(Math.floor(m / 60)).padStart(2, "0");
                        const min = String(m % 60).padStart(2, "0");
                        setStartTimeStr(`${h}:${min}`);
                      }
                    }}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 font-mono text-sm font-bold text-white outline-none placeholder:text-slate-500 focus:border-[#38BDF8]"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-400">
                    Sampai Jam (24 jam)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="16:00"
                    value={endTimeStr}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/[^0-9:.]/g, "");
                      setEndTimeStr(clean);
                      setFeedback(null);
                    }}
                    onBlur={() => {
                      const m = parseTimeToMinutes(endTimeStr);
                      if (m !== null) {
                        const h = String(Math.floor(m / 60)).padStart(2, "0");
                        const min = String(m % 60).padStart(2, "0");
                        setEndTimeStr(`${h}:${min}`);
                      }
                    }}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 font-mono text-sm font-bold text-white outline-none placeholder:text-slate-500 focus:border-[#38BDF8]"
                  />
                </div>
              </div>
              {!hasAnyFreeSlot ? (
                <p className="mt-1.5 text-xs font-semibold text-rose-400">
                  Semua jam di {selectedDayLabel} sudah penuh. Cek &amp; pilih hari lain di denah.
                </p>
              ) : (
                !timeEval.valid &&
                timeEval.error && (
                  <p className="mt-1.5 text-xs font-semibold text-amber-300">
                    {timeEval.error}
                  </p>
                )
              )}
            </div>
          </div>
        )}

        {feedback && (
          <p className="mt-4 rounded-xl bg-amber-400/15 px-3 py-2 text-xs font-semibold text-amber-300">
            {feedback}
          </p>
        )}

        {/* Booking CTA (tanpa card) */}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          {status === "perawatan" ? (
            <button
              type="button"
              disabled
              className="flex-1 rounded-full bg-white/10 py-3 text-sm font-bold text-slate-400 opacity-50"
            >
              Sedang Perawatan
            </button>
          ) : (
            <button
              type="button"
              disabled={!timeEval.valid || submitting || !hasAnyFreeSlot}
              onClick={handleBook}
              className="flex-1 rounded-full bg-[#CFE9FF] py-3 text-sm font-extrabold text-[#0B0F17] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {!hasAnyFreeSlot
                ? "Penuh — Cek Hari Lain"
                : submitting
                  ? "Memproses..."
                  : timeEval.valid
                    ? `Booking ${startTimeStr}–${endTimeStr} · ${formatRupiah(
                        computedPrice
                      )}`
                    : "Atur Jam Main (10.20–21.00)"}
            </button>
          )}
        </div>
      </div>

      <AuthModal
        open={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={(identity) => {
          setShowAuthModal(false);
          void proceedBooking(identity);
        }}
      />
    </div>,
    document.body
  );
}
