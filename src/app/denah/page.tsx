"use client";

import { useMemo, useState } from "react";
import { FloorMap } from "@/components/denah/FloorMap";
import { ScheduleBoardModal } from "@/components/denah/ScheduleBoardModal";
import { SquadMatcherModal } from "@/components/denah/SquadMatcherModal";
import { StationSheet } from "@/components/denah/StationSheet";
import { useVenue } from "@/lib/realtime/VenueProvider";
import type { StationType } from "@/types/rentalin";

const TYPE_FILTERS: { key: "all" | StationType; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "reguler", label: "Reguler" },
  { key: "vip", label: "VIP" },
  { key: "board", label: "Board Game" },
];

export default function DenahPage() {
  const { nowMs, games, stationGamesMap, getComputedStates } = useVenue();
  const [typeFilter, setTypeFilter] = useState<"all" | StationType>("all");
  const [gameFilterId, setGameFilterId] = useState<string>("");
  const [dayOffset, setDayOffset] = useState(0);
  const [showScheduleBoard, setShowScheduleBoard] = useState(false);
  const [showSquadMatcher, setShowSquadMatcher] = useState(false);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    null
  );

  const slotStartMs = useMemo(() => {
    const d = new Date(nowMs);
    d.setDate(d.getDate() + dayOffset);
    if (dayOffset > 0) d.setHours(10, 20, 0, 0);
    return d.getTime();
  }, [nowMs, dayOffset]);
  const slotEndMs = slotStartMs + 3600000;

  const states = getComputedStates(slotStartMs, slotEndMs);

  const highlightedStationIds = useMemo(() => {
    if (typeFilter === "all" && !gameFilterId) return null;
    const set = new Set<string>();
    for (const st of states) {
      const matchType =
        typeFilter === "all" || st.station.type === typeFilter;
      const matchGame =
        !gameFilterId ||
        (stationGamesMap[st.station.id] ?? []).includes(gameFilterId);
      if (matchType && matchGame) {
        set.add(st.station.id);
      }
    }
    return set;
  }, [states, typeFilter, gameFilterId, stationGamesMap]);

  const selectedState =
    states.find((s) => s.station.id === selectedStationId) ?? null;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">Denah Meja Live</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          Ketuk meja atau TV untuk lihat game terpasang, jadwal terisi, atau
          kunci paket bermain.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="sticker-box flex flex-col gap-3 rounded-2xl p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {TYPE_FILTERS.map((f) => {
            const active = typeFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setTypeFilter(f.key)}
                className="sticker-btn rounded-xl px-3 py-1.5 text-xs font-bold"
                style={{
                  backgroundColor: active
                    ? "var(--kuning)"
                    : "var(--paper)",
                  color: active ? "#1D1A2F" : "var(--ink)",
                }}
              >
                {f.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowScheduleBoard(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-3.5 py-1.5 text-xs font-extrabold text-[#7FE3FF] transition-colors hover:bg-[#38BDF8]/25"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>Lihat Slot Terbooking</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSquadMatcher(true)}
            className="px-2 py-1.5 text-xs font-bold text-[#38BDF8] hover:underline"
          >
            Cocokkan Squad
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="game-filter" className="shrink-0 text-xs font-bold">
            Cari Game:
          </label>
          <select
            id="game-filter"
            value={gameFilterId}
            onChange={(e) => setGameFilterId(e.target.value)}
            className="w-full rounded-xl border-2 px-3 py-1.5 text-xs font-bold outline-none sm:w-56"
            style={{
              backgroundColor: "var(--paper)",
              borderColor: "var(--border-ink)",
            }}
          >
            <option value="">Semua Game ({games.length})</option>
            {games.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Floor Map */}
      <FloorMap
        states={states}
        selectedStationId={selectedStationId}
        highlightedStationIds={highlightedStationIds}
        onSelectStation={setSelectedStationId}
        dayOffset={dayOffset}
        onDayOffsetChange={setDayOffset}
      />

      <StationSheet
        state={selectedState}
        slotStartMs={slotStartMs}
        onClose={() => setSelectedStationId(null)}
      />

      <ScheduleBoardModal
        open={showScheduleBoard}
        dayOffset={dayOffset}
        onDayOffsetChange={setDayOffset}
        onClose={() => setShowScheduleBoard(false)}
        onSelectStation={setSelectedStationId}
      />

      <SquadMatcherModal
        open={showSquadMatcher}
        onClose={() => setShowSquadMatcher(false)}
        onSelectStation={setSelectedStationId}
      />
    </div>
  );
}
