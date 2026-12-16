"use client";

import { useState } from "react";
import FadeContent from "@/components/ui/FadeContent";
import { formatCountdown, formatRupiah } from "@/lib/domain/codes";
import { useVenueClock } from "@/lib/realtime/VenueProvider";
import type { StationComputedState } from "@/types/rentalin";

function LiveSelectedSubtitle({ state }: { state: StationComputedState }) {
  const clockMs = useVenueClock();
  const targetIso =
    state.hold && !state.hold.claimed
      ? state.hold.expires_at
      : state.session && !state.session.closed_at
        ? state.session.ends_at
        : null;
  const remaining = targetIso
    ? Math.max(0, Date.parse(targetIso) - clockMs)
    : state.remainingMs;

  return (
    <p className="mt-0.5 text-xs text-slate-400">
      {remaining
        ? `Sisa sesi ${formatCountdown(remaining)} · Bisa antre atau booking jam berikutnya`
        : "Siap digunakan"}
    </p>
  );
}

interface FloorMapProps {
  states: StationComputedState[];
  selectedStationId: string | null;
  highlightedStationIds?: Set<string> | null;
  onSelectStation: (stationId: string) => void;
  compact?: boolean;
}

function SeatGlyph({
  selected,
  occupied,
  label,
  sublabel,
  wide = false,
  dimmed = false,
  pulse = false,
  onClick,
}: {
  selected: boolean;
  occupied: boolean;
  label: string;
  sublabel?: string;
  wide?: boolean;
  dimmed?: boolean;
  pulse?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}${occupied ? " (Terisi)" : selected ? " (Dipilih)" : " (Tersedia)"}`}
      className={`group relative flex flex-col items-center justify-center rounded-xl border transition-all duration-200 select-none ${
        wide ? "h-16 px-3 sm:h-20" : "h-12 w-full sm:h-14"
      } ${pulse ? "ring-1 ring-amber-400/60" : ""} ${
        selected
          ? "border-[#CFE9FF] bg-[#CFE9FF] text-[#0B0F17] shadow-[0_0_20px_rgba(207,233,255,0.35)] scale-[1.03]"
          : occupied
            ? "border-white/5 bg-[#121722] text-white/25 hover:border-white/15 hover:text-white/45"
            : "border-white/15 bg-[#1A2232] text-[#E2E8F0] hover:border-[#CFE9FF]/60 hover:bg-[#222C40]"
      }`}
      style={{ opacity: dimmed ? 0.22 : 1 }}
    >
      {/* Subtle seat/booth backrest lip */}
      <span
        className={`pointer-events-none absolute top-1 h-0.5 rounded-full transition-colors ${
          wide ? "w-10" : "w-5"
        } ${
          selected
            ? "bg-[#0B0F17]/25"
            : occupied
              ? "bg-white/10"
              : "bg-white/20 group-hover:bg-[#CFE9FF]/50"
        }`}
      />

      {selected ? (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      ) : occupied ? (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      ) : null}

      <span
        className={`font-mono text-[10px] font-bold leading-tight sm:text-[11px] ${
          selected || occupied ? "mt-0.5" : ""
        }`}
      >
        {label}
      </span>
      {sublabel && (
        <span
          className={`text-[9px] font-medium leading-none ${
            selected ? "text-[#0B0F17]/75" : "text-white/45"
          }`}
        >
          {sublabel}
        </span>
      )}
    </button>
  );
}

export function FloorMap({
  states,
  selectedStationId,
  highlightedStationIds = null,
  onSelectStation,
  compact = false,
}: FloorMapProps) {
  const [floor, setFloor] = useState<1 | 2>(1);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const activeId = selectedStationId ?? previewId;
  const activeState = states.find((s) => s.station.id === activeId) ?? null;

  const floor1States = states.filter((s) => s.station.floor === 1);
  const floor2States = states.filter((s) => s.station.floor === 2);

  const regulerStates = floor1States.filter((s) => s.station.type === "reguler");
  const boardStates = floor1States.filter((s) => s.station.type === "board");
  const vipStates = floor2States.filter((s) => s.station.type === "vip");

  const floor1Empty = floor1States.filter((s) => s.status === "kosong").length;
  const floor2Empty = floor2States.filter((s) => s.status === "kosong").length;

  const handleSeatClick = (st: StationComputedState) => {
    if (previewId === st.station.id) {
      onSelectStation(st.station.id);
      return;
    }
    setPreviewId(st.station.id);
  };

  const isOccupied = (st: StationComputedState) =>
    st.status === "sedang_main" ||
    st.status === "dipegang" ||
    st.status === "perawatan";

  const isDimmed = (id: string) =>
    highlightedStationIds !== null && !highlightedStationIds.has(id);

  return (
    <div className="w-full rounded-3xl border border-white/10 bg-[#0B0F17] p-4 text-[#F8FAFC] sm:p-6">
      {/* Header + Floor Switcher */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h3 className="font-display text-2xl leading-tight sm:text-3xl">
            Pilih tempat dudukmu.
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            {floor === 1
              ? "Lantai 1 · 10 Unit Reguler PS4 & 6 Meja Board Game"
              : "Lantai 2 · 4 Ruang VIP Privat PS5"}
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-white/10 bg-[#121722] p-1">
          <button
            type="button"
            onClick={() => setFloor(1)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              floor === 1
                ? "bg-[#CFE9FF] text-[#0B0F17]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Lantai 1 ({floor1Empty})
          </button>
          <button
            type="button"
            onClick={() => setFloor(2)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              floor === 2
                ? "bg-[#CFE9FF] text-[#0B0F17]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Lantai 2 · VIP ({floor2Empty})
          </button>
        </div>
      </div>

      {/* Clean Architectural Entrance / Counter Marker (not a cinema screen) */}
      <div className="mt-5 flex justify-center">
        <div className="inline-flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#121722] px-4 py-2 text-slate-300">
          {floor === 1 ? (
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M13 4h3a2 2 0 0 1 2 2v14" />
              <path d="M2 20h3" />
              <path d="M13 20h9" />
              <path d="M10 12v.01" />
              <path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z" />
            </svg>
          ) : (
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 20h4v-4h4v-4h4V8h4" />
            </svg>
          )}
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em]">
            {floor === 1 ? "MEJA KASIR & PINTU MASUK" : "TANGGA NAIK & LOUNGE VIP"}
          </span>
        </div>
      </div>

      {/* Seat / Booth Map with Smooth Floor Transition */}
      <FadeContent
        key={floor}
        trigger="mount"
        effect="focus"
        blur={4}
        duration={0.48}
        ease="power2.out"
        stagger={0.07}
      >
        {floor === 1 ? (
        <div className="mx-auto mt-6 max-w-xl space-y-6">
          {/* 10 Reguler PS4 (2 rows of 5) */}
          <div>
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-400">
              <span>Reguler PS4 · Lesehan</span>
              <span className="font-mono">Rp 8.000/jam</span>
            </div>
            <div className="space-y-2.5">
              {[0, 5].map((startIdx, rowIdx) => (
                <div key={startIdx} className="flex items-center gap-2 sm:gap-3">
                  <span className="w-4 font-mono text-[11px] font-bold text-slate-500">
                    {rowIdx === 0 ? "A" : "B"}
                  </span>
                  <div className="grid flex-1 grid-cols-5 gap-2 sm:gap-2.5">
                    {regulerStates.slice(startIdx, startIdx + 5).map((st, colIdx) => (
                      <SeatGlyph
                        key={st.station.id}
                        label={`#${startIdx + colIdx + 1}`}
                        selected={activeId === st.station.id}
                        occupied={isOccupied(st)}
                        pulse={st.status === "tinggal_10_menit"}
                        dimmed={isDimmed(st.station.id)}
                        onClick={() => handleSeatClick(st)}
                      />
                    ))}
                  </div>
                  <span className="w-4 text-right font-mono text-[11px] font-bold text-slate-500">
                    {rowIdx === 0 ? "A" : "B"}
                  </span>
                </div>
              ))}
              {/* Column numbers 1..5 */}
              <div className="flex items-center gap-2 pt-0.5 sm:gap-3">
                <span className="w-4" />
                <div className="grid flex-1 grid-cols-5 gap-2 text-center font-mono text-[10px] text-slate-500 sm:gap-2.5">
                  <span>1</span>
                  <span>2</span>
                  <span>3</span>
                  <span>4</span>
                  <span>5</span>
                </div>
                <span className="w-4" />
              </div>
            </div>
          </div>

          {/* 6 Board Game Tables (2 rows of 3) */}
          <div className="border-t border-white/10 pt-5">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-400">
              <span>Area Board Game · Meja Besar</span>
              <span className="font-mono">Rp 15.000/meja/jam</span>
            </div>
            <div className="space-y-2.5">
              {[0, 3].map((startIdx, rowIdx) => (
                <div key={startIdx} className="flex items-center gap-2 sm:gap-3">
                  <span className="w-4 font-mono text-[11px] font-bold text-slate-500">
                    {rowIdx === 0 ? "C" : "D"}
                  </span>
                  <div className="grid flex-1 grid-cols-3 gap-2.5">
                    {boardStates.slice(startIdx, startIdx + 3).map((st) => (
                      <SeatGlyph
                        key={st.station.id}
                        wide
                        label={st.station.name.replace("Meja Board ", "Meja ")}
                        selected={activeId === st.station.id}
                        occupied={isOccupied(st)}
                        pulse={st.status === "tinggal_10_menit"}
                        dimmed={isDimmed(st.station.id)}
                        onClick={() => handleSeatClick(st)}
                      />
                    ))}
                  </div>
                  <span className="w-4 text-right font-mono text-[11px] font-bold text-slate-500">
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
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <span>4 Ruang VIP Privat · PS5 & Sofa AC</span>
            <span className="font-mono">Mulai Rp 20.000/jam</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {vipStates.map((st) => {
              const hasGtaVi =
                st.station.id === "st-15" ||
                st.station.id === "st-16" ||
                st.station.slug === "st-15" ||
                st.station.slug === "st-16";
              return (
                <SeatGlyph
                  key={st.station.id}
                  wide
                  label={st.station.name}
                  sublabel={hasGtaVi ? "PS5 · GTA VI" : "PS5"}
                  selected={activeId === st.station.id}
                  occupied={isOccupied(st)}
                  pulse={st.status === "tinggal_10_menit"}
                  dimmed={isDimmed(st.station.id)}
                  onClick={() => handleSeatClick(st)}
                />
              );
            })}
          </div>
        </div>
      )}
      </FadeContent>

      {/* Minimal 3-Item Legend */}
      <div className="mt-6 flex items-center justify-center gap-6 border-t border-white/10 pt-4 text-xs text-slate-400">
        <span className="flex items-center gap-2">
          <span className="inline-block h-4 w-4 rounded border border-white/15 bg-[#1A2232]" />
          Tersedia
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#CFE9FF] text-[10px] font-bold text-[#0B0F17]">
            ✓
          </span>
          Dipilih
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-white/5 bg-[#121722] text-[10px] text-white/30">
            ✕
          </span>
          Terisi
        </span>
      </div>

      {/* Cinema-style Bottom Selection Bar */}
      <div className="mt-5 rounded-2xl border border-white/10 bg-[#121722] p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            {activeState ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg text-white">
                    {activeState.station.name}
                  </span>
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-300">
                    {activeState.station.console ?? "Board"} · Lantai{" "}
                    {activeState.station.floor}
                  </span>
                </div>
                <LiveSelectedSubtitle state={activeState} />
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
            <button
              type="button"
              disabled={!activeState}
              onClick={() => {
                if (activeState) onSelectStation(activeState.station.id);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#CFE9FF] px-5 py-2.5 text-xs font-extrabold text-[#0B0F17] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm"
            >
              <span>Lanjut ke Booking</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
