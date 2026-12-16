"use client";

import { useMemo, useState } from "react";
import { FloorMap } from "@/components/denah/FloorMap";
import { StationSheet } from "@/components/denah/StationSheet";
import { STATION_GAME_MAP } from "@/data/seed";
import { estimateWaitMinutes } from "@/lib/domain/queueEstimate";
import { STATUS_META } from "@/lib/domain/stationStatus";
import { useVenue } from "@/lib/realtime/VenueProvider";
import type { StationType, StationVisualStatus } from "@/types/rentalin";

const TYPE_FILTERS: { key: "all" | StationType; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "reguler", label: "Reguler" },
  { key: "vip", label: "VIP" },
  { key: "board", label: "Board Game" },
];

export default function DenahPage() {
  const { nowMs, games, queue, getComputedStates } = useVenue();
  const [typeFilter, setTypeFilter] = useState<"all" | StationType>("all");
  const [gameFilterId, setGameFilterId] = useState<string>("");
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    null
  );

  const slotStartMs = nowMs;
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
        (STATION_GAME_MAP[st.station.id] ?? []).includes(gameFilterId);
      if (matchType && matchGame) {
        set.add(st.station.id);
      }
    }
    return set;
  }, [states, typeFilter, gameFilterId]);

  const selectedState =
    states.find((s) => s.station.id === selectedStationId) ?? null;

  const waitingQueue = queue.filter((q) => q.status === "waiting");

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">Denah Meja Live</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          Ketuk meja atau TV untuk lihat game terpasang, sisa waktu, atau
          kunci meja.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="sticker-box flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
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
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="game-filter" className="text-xs font-bold shrink-0">
            Cari Game:
          </label>
          <select
            id="game-filter"
            value={gameFilterId}
            onChange={(e) => setGameFilterId(e.target.value)}
            className="w-full rounded-xl border-2 px-3 py-1.5 text-xs font-semibold sm:w-52"
            style={{
              backgroundColor: "var(--paper)",
              borderColor: "var(--border-ink)",
            }}
          >
            <option value="">Semua Game</option>
            {games.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title} ({g.platform})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main SVG Floor Map */}
      <div className="sticker-box rounded-3xl p-3 sm:p-5">
        <FloorMap
          states={states}
          selectedStationId={selectedStationId}
          highlightedStationIds={highlightedStationIds}
          onSelectStation={setSelectedStationId}
        />

        {/* Status Legend */}
        <div className="mt-4 flex flex-wrap gap-3 border-t-2 pt-3 text-xs font-bold" style={{ borderColor: "var(--border-ink)" }}>
          {(Object.keys(STATUS_META) as StationVisualStatus[]).map((key) => {
            const meta = STATUS_META[key];
            return (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span
                  className="h-3.5 w-3.5 rounded-md border-2"
                  style={{
                    backgroundColor: meta.colorVar,
                    borderColor: "var(--border-ink)",
                  }}
                />
                {meta.label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Live Queue Info */}
      {waitingQueue.length > 0 && (
        <div
          className="sticker-box rounded-2xl p-4"
          aria-live="polite"
        >
          <p className="text-xs font-bold uppercase" style={{ color: "var(--ink-muted)" }}>
            Antrean Aktif ({waitingQueue.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {waitingQueue.map((entry, idx) => {
              const est = estimateWaitMinutes(
                entry.station_type,
                states,
                idx
              );
              return (
                <div
                  key={entry.id}
                  className="sticker-box-sm rounded-xl px-3 py-2 text-xs font-bold"
                  style={{ backgroundColor: "var(--paper)" }}
                >
                  #{idx + 1} {entry.nickname} ({entry.station_type.toUpperCase()})
                  · kira-kira {est} menit
                </div>
              );
            })}
          </div>
        </div>
      )}

      <StationSheet
        state={selectedState}
        slotStartMs={slotStartMs}
        onClose={() => setSelectedStationId(null)}
      />
    </div>
  );
}
