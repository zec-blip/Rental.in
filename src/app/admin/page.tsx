"use client";

import { formatCountdown } from "@/lib/domain/codes";
import { STATUS_META } from "@/lib/domain/stationStatus";
import { useVenue } from "@/lib/realtime/VenueProvider";

export default function AdminDashboardPage() {
  const {
    getComputedStates,
    startSession,
    extendSession,
    closeSession,
    toggleStationActive,
    demoExpoActive,
    toggleDemoExpo,
    resetDemoData,
  } = useVenue();

  const states = getComputedStates();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl">
            Panel Pemilik Rental
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
            Kontrol cepat tiap meja dari HP. Perubahan langsung sinkron ke denah
            publik.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleDemoExpo}
            className="sticker-btn rounded-xl px-4 py-2 text-xs font-bold"
            style={{
              backgroundColor: demoExpoActive
                ? "var(--tosca)"
                : "var(--kuning)",
              color: "#1D1A2F",
            }}
          >
            {demoExpoActive ? "Mode Demo Expo: AKTIF" : "Nyalakan Demo Expo"}
          </button>
          <button
            type="button"
            onClick={resetDemoData}
            className="sticker-btn rounded-xl px-4 py-2 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--tomat)" }}
          >
            Reset Data Seed
          </button>
        </div>
      </div>

      {/* Station Quick Controls */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {states.map((st) => {
          const meta = STATUS_META[st.status];
          return (
            <div key={st.station.id} className="sticker-box rounded-3xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl">{st.station.name}</h2>
                  <p className="text-xs font-semibold" style={{ color: "var(--ink-muted)" }}>
                    {st.station.type.toUpperCase()} · Lantai {st.station.floor}
                  </p>
                </div>
                <span
                  className="sticker-box-sm rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: meta.colorVar,
                    color:
                      meta.textDark || st.status === "kosong"
                        ? "#1D1A2F"
                        : "#FFF4DC",
                  }}
                >
                  {meta.label}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs font-bold">
                <span style={{ color: "var(--ink-muted)" }}>Sisa waktu:</span>
                <span className="font-mono-num text-sm">
                  {st.remainingMs ? formatCountdown(st.remainingMs) : "—"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => startSession(st.station.id, 60)}
                  className="sticker-btn rounded-xl py-2 text-xs font-bold"
                  style={{ backgroundColor: "var(--tosca)", color: "#1D1A2F" }}
                >
                  Mulai 60m
                </button>
                <button
                  type="button"
                  onClick={() => extendSession(st.station.id, 30)}
                  className="sticker-btn rounded-xl py-2 text-xs font-bold"
                  style={{ backgroundColor: "var(--kuning)", color: "#1D1A2F" }}
                >
                  +30 Menit
                </button>
                <button
                  type="button"
                  onClick={() => closeSession(st.station.id)}
                  className="sticker-btn rounded-xl py-2 text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--tomat)" }}
                >
                  Selesai
                </button>
                <button
                  type="button"
                  onClick={() => toggleStationActive(st.station.id)}
                  className="sticker-btn rounded-xl py-2 text-xs font-bold"
                  style={{ backgroundColor: "var(--paper)" }}
                >
                  {st.station.is_active ? "Perawatan" : "Aktifkan"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
