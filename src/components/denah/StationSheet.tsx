"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AuthModal } from "@/components/auth/AuthModal";
import { formatCountdown, formatRupiah } from "@/lib/domain/codes";
import { getWibParts, wibDateToMs } from "@/lib/domain/dateFormat";
import {
  buildHalfHourSlots,
  getOperatingHoursForWib,
  getPackagePrice,
  minutesToColon,
  minutesToDot,
  PLAY_PACKAGES,
} from "@/lib/domain/schedule";
import { STATUS_META } from "@/lib/domain/stationStatus";
import { validateIndonesianWhatsApp } from "@/lib/domain/whatsapp";
import { useVenue, useVenueClock } from "@/lib/realtime/VenueProvider";
import type { StationComputedState } from "@/types/rentalin";

interface StationSheetProps {
  state: StationComputedState | null;
  slotStartMs: number;
  onClose: () => void;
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
  const [selectionDraft, setSelectionDraft] = useState<{
    key: string;
    startMin: number;
    packageId: string;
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
  const dayHours = useMemo(
    () => getOperatingHoursForWib(selectedWib.year, selectedWib.month, selectedWib.day),
    [selectedWib]
  );
  const dayStartMs = useMemo(
    () => wibDateToMs(selectedWib.year, selectedWib.month, selectedWib.day, 0, 0),
    [selectedWib]
  );
  const isTodayWib = selectedWib.dateKey === nowWib.dateKey;
  const effectiveMinMinutes = isTodayWib
    ? Math.min(dayHours.closeMin, Math.max(dayHours.openMin, nowWib.minutesOfDay))
    : dayHours.openMin;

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
    const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000;

    const busyMin: { start: number; end: number }[] = [];
    for (const iv of busyIntervals) {
      if (iv.end <= dayStartMs || iv.start >= dayEndMs) continue;
      const clampedStart = Math.max(iv.start, dayStartMs);
      const clampedEnd = Math.min(iv.end, dayEndMs);
      const sMin = Math.max(effectiveMinMinutes, Math.round((clampedStart - dayStartMs) / 60000));
      const eMin = Math.min(dayHours.closeMin, Math.round((clampedEnd - dayStartMs) / 60000));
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
    if (effectiveMinMinutes > dayHours.openMin) {
      segments.push({
        type: "past",
        startMin: dayHours.openMin,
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
    if (cursor < dayHours.closeMin) {
      segments.push({ type: "free", startMin: cursor, endMin: dayHours.closeMin });
    }
    return segments;
  }, [busyIntervals, dayStartMs, dayHours, effectiveMinMinutes]);

  const startOptions = useMemo(() => {
    const base = buildHalfHourSlots(dayHours.openMin, dayHours.closeMin);
    if (
      isTodayWib &&
      effectiveMinMinutes >= dayHours.openMin &&
      effectiveMinMinutes <= dayHours.closeMin - 60 &&
      !base.includes(effectiveMinMinutes)
    ) {
      base.unshift(effectiveMinMinutes);
      base.sort((a, b) => a - b);
    }
    return base
      .filter((m) => m >= effectiveMinMinutes && m <= dayHours.closeMin - 60)
      .map((startMin) => {
        const sMs = dayStartMs + startMin * 60000;
        const eMs = sMs + 60 * 60000;
        const conflict1h = busyIntervals.some((iv) => sMs < iv.end && eMs > iv.start);
        return { startMin, available: !conflict1h };
      });
  }, [dayHours, isTodayWib, effectiveMinMinutes, dayStartMs, busyIntervals]);

  const hasAnyFreeSlot = useMemo(
    () => startOptions.some((o) => o.available),
    [startOptions]
  );

  const draftKey = `${stationId}-${selectedWib.dateKey}`;
  const defaultStartMin = useMemo(() => {
    const firstOpen = startOptions.find((o) => o.available);
    return firstOpen ? firstOpen.startMin : effectiveMinMinutes;
  }, [startOptions, effectiveMinMinutes]);

  const selectedStartMin =
    selectionDraft?.key === draftKey ? selectionDraft.startMin : defaultStartMin;
  const selectedPackageId =
    selectionDraft?.key === draftKey ? selectionDraft.packageId : PLAY_PACKAGES[0].id;

  const selectedPackage =
    PLAY_PACKAGES.find((p) => p.id === selectedPackageId) ?? PLAY_PACKAGES[0];

  const startTimeStr = minutesToColon(selectedStartMin);
  const endTimeStr = minutesToColon(selectedStartMin + selectedPackage.minutes);

  const timeEval = useMemo(() => {
    const startMin = selectedStartMin;
    const endMin = startMin + selectedPackage.minutes;
    if (startMin < dayHours.openMin || endMin > dayHours.closeMin) {
      return {
        valid: false,
        error: `Paket melewati jam tutup (${dayHours.closeLabel} WIB). Pilih jam lebih awal atau durasi lebih singkat.`,
        startMs: 0,
        endMs: 0,
        durationMin: selectedPackage.minutes,
      };
    }
    if (isTodayWib && startMin < effectiveMinMinutes) {
      return {
        valid: false,
        error: `Jam mulai minimal ${minutesToDot(effectiveMinMinutes)} WIB (jam sebelumnya sudah lewat).`,
        startMs: 0,
        endMs: 0,
        durationMin: selectedPackage.minutes,
      };
    }
    const startMs = dayStartMs + startMin * 60000;
    const endMs = dayStartMs + endMin * 60000;
    const conflict = busyIntervals.some(
      (iv) => startMs < iv.end && endMs > iv.start
    );

    if (conflict) {
      return {
        valid: false,
        error: "Meja sudah terisi pada durasi paket tersebut. Kurangi durasi paket atau ganti jam mulai.",
        startMs,
        endMs,
        durationMin: selectedPackage.minutes,
      };
    }

    return {
      valid: true,
      error: null,
      startMs,
      endMs,
      durationMin: selectedPackage.minutes,
    };
  }, [
    selectedStartMin,
    selectedPackage,
    dayHours,
    dayStartMs,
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

  const computedPrice = getPackagePrice(
    station.price_per_hour,
    selectedPackage.minutes
  );

  const proceedBooking = async (identity?: { nickname: string; phone: string }) => {
    if (submitting) return;
    if (!timeEval.valid) {
      setFeedback(timeEval.error ?? "Periksa kembali jam main Anda.");
      return;
    }
    setFeedback(null);
    setSubmitting(true);
    let navigating = false;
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
        if (res.error?.toLowerCase().includes("whatsapp")) {
          setFeedback(null);
          setShowAuthModal(true);
          return;
        }
        setFeedback(res.error ?? "Gagal memesan meja.");
        return;
      }
      navigating = true;
      // Keep button locked as "Memproses booking..." until redirect unmounts this sheet
      router.push(`/booking/${res.booking.code}`);
    } finally {
      if (!navigating) setSubmitting(false);
    }
  };

  const hasValidPhone = validateIndonesianWhatsApp(
    currentUser.phone ?? ""
  ).valid;

  const needsGuestIdentity =
    currentUser.provider !== "email" &&
    (!hasValidPhone || currentUser.nickname === "Pemain Tamu");

  const handleBook = () => {
    setFeedback(null);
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
      className="fixed inset-0 z-[100] flex cursor-pointer items-end justify-center bg-black/78 p-2 pb-5 md:items-center md:bg-black/70 md:p-4 md:backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Detail ${station.name}`}
        onClick={(e) => e.stopPropagation()}
        style={{ "--sheet-h": `${Math.max(58, sheetHeightVh)}dvh` } as React.CSSProperties}
        className={`no-scrollbar animate-sheet-up max-h-[var(--sheet-h)] w-full max-w-[440px] cursor-default overflow-y-auto rounded-3xl border border-white/10 bg-[#0F131C] p-5 text-[#F8FAFC] shadow-2xl sm:p-6 md:max-h-[82dvh] ${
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
          <AnimatePresence initial={false}>
            {showAllGames && (
              <motion.div
                key="all-games-drawer"
                initial={{ opacity: 0, height: 0, y: -14, scaleY: 0.9 }}
                animate={{ opacity: 1, height: "auto", y: 0, scaleY: 1 }}
                exit={{ opacity: 0, height: 0, y: -10, scaleY: 0.9 }}
                transition={{
                  type: "spring",
                  stiffness: 250,
                  damping: 17,
                  mass: 0.85,
                }}
                style={{ transformOrigin: "top center", overflow: "hidden" }}
              >
                <div className="mt-2.5 flex flex-wrap gap-1.5 pt-0.5">
                  {installedGames.map((g) => (
                    <span
                      key={g.id}
                      className="rounded-lg bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-slate-200"
                    >
                      {g.title}
                    </span>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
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

              {/* Timeline Strip sesuai jam buka hari ini */}
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                {daySegments.map((seg, i) => {
                  const pct =
                    ((seg.endMin - seg.startMin) /
                      (dayHours.closeMin - dayHours.openMin)) *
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
                <span>{dayHours.openLabel}</span>
                <span>{dayHours.midLabel}</span>
                <span>{dayHours.closeLabel}</span>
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
                  if (dur < 60) return null;
                  return (
                    <button
                      key={`f-${i}`}
                      type="button"
                      onClick={() => {
                        setSelectionDraft({
                          key: draftKey,
                          startMin: seg.startMin,
                          packageId: selectedPackageId,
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

            {/* 1. Pilih Jam Mulai */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  1. Pilih Jam Mulai ({dayHours.openLabel} – {dayHours.closeLabel} WIB)
                </label>
                <span className="font-mono text-xs font-bold text-[#38BDF8]">
                  {startTimeStr} – {endTimeStr} WIB
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                {startOptions.map((opt) => {
                  const active = opt.startMin === selectedStartMin;
                  return (
                    <button
                      key={opt.startMin}
                      type="button"
                      disabled={!opt.available}
                      onClick={() => {
                        setSelectionDraft({
                          key: draftKey,
                          startMin: opt.startMin,
                          packageId: selectedPackageId,
                        });
                        setFeedback(null);
                      }}
                      className={`rounded-xl px-2 py-1.5 font-mono text-xs font-bold transition-all ${
                        active
                          ? "bg-[#38BDF8] text-[#0B0F17]"
                          : opt.available
                            ? "bg-white/[0.05] text-slate-200 hover:bg-white/[0.11]"
                            : "cursor-not-allowed bg-transparent text-slate-600 line-through"
                      }`}
                    >
                      {minutesToDot(opt.startMin)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Pilih Paket Bermain (tanpa card/pill) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  2. Pilih Paket Bermain
                </label>
                <span className="text-[11px] text-slate-400">
                  {selectedPackage.name} · {selectedPackage.hoursLabel}
                </span>
              </div>

              <div className="divide-y divide-white/8">
                {PLAY_PACKAGES.map((pkg) => {
                  const pkgEndMin = selectedStartMin + pkg.minutes;
                  const sMs = dayStartMs + selectedStartMin * 60000;
                  const eMs = dayStartMs + pkgEndMin * 60000;
                  const fitsHours = pkgEndMin <= dayHours.closeMin;
                  const noConflict = !busyIntervals.some(
                    (iv) => sMs < iv.end && eMs > iv.start
                  );
                  const allowed = fitsHours && noConflict;
                  const active = pkg.id === selectedPackage.id;
                  const pkgPrice = getPackagePrice(station.price_per_hour, pkg.minutes);

                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      disabled={!allowed}
                      onClick={() => {
                        setSelectionDraft({
                          key: draftKey,
                          startMin: selectedStartMin,
                          packageId: pkg.id,
                        });
                        setFeedback(null);
                      }}
                      className={`flex w-full items-center justify-between px-2 py-2.5 text-left transition-colors ${
                        active
                          ? "bg-[#38BDF8]/12 text-white"
                          : allowed
                            ? "hover:bg-white/[0.04]"
                            : "cursor-not-allowed opacity-35"
                      }`}
                    >
                      <div className="min-w-0 pr-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              active ? "bg-[#38BDF8]" : "bg-white/20"
                            }`}
                          />
                          <span className="text-xs font-extrabold text-white">
                            {pkg.name}
                          </span>
                          {pkg.badge && (
                            <span className="text-[10px] font-bold text-[#7FE3FF]">
                              · {pkg.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 pl-4 text-[10px] text-slate-400">
                          {pkg.hoursLabel} ({pkg.minutes} mnt) · {pkg.tagline}
                        </p>
                      </div>
                      <span className="font-mono shrink-0 text-xs font-extrabold text-[#38BDF8]">
                        {formatRupiah(pkgPrice)}
                      </span>
                    </button>
                  );
                })}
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
                  ? "Memproses booking..."
                  : timeEval.valid
                    ? `Booking ${selectedPackage.name} (${startTimeStr}–${endTimeStr}) · ${formatRupiah(
                        computedPrice
                      )}`
                    : `Pilih Jam & Paket (${dayHours.openLabel}–${dayHours.closeLabel})`}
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
