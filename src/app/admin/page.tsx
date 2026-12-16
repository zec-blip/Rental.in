"use client";

import { useState } from "react";
import { formatCountdown } from "@/lib/domain/codes";
import { STATUS_META } from "@/lib/domain/stationStatus";
import { useVenue, useVenueClock } from "@/lib/realtime/VenueProvider";
import type { StationComputedState } from "@/types/rentalin";

function LiveRemainingTime({ state }: { state: StationComputedState }) {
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
    <span className="font-mono-num text-sm">
      {remaining ? formatCountdown(remaining) : "—"}
    </span>
  );
}

export default function AdminDashboardPage() {
  const {
    isDemoLocal,
    getComputedStates,
    startSession,
    extendSession,
    closeSession,
    toggleStationActive,
    checkInBooking,
    demoExpoActive,
    toggleDemoExpo,
    resetDemoData,
  } = useVenue();

  const [checkInCode, setCheckInCode] = useState("");
  const [adminMessage, setAdminMessage] = useState<string | null>(null);
  const states = getComputedStates();

  const handleAction = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setAdminMessage(null);
    const res = await fn();
    if (!res.ok && res.error) {
      setAdminMessage(res.error);
    }
  };

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInCode.trim()) return;
    setAdminMessage(null);
    const res = await checkInBooking(checkInCode);
    if (!res.ok) {
      setAdminMessage(res.error ?? "Gagal check-in booking.");
      return;
    }
    setAdminMessage(`Check-in ${checkInCode.toUpperCase()} berhasil!`);
    setCheckInCode("");
  };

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
          <form onSubmit={handleCheckIn} className="flex gap-1.5">
            <input
              type="text"
              maxLength={8}
              value={checkInCode}
              onChange={(e) => setCheckInCode(e.target.value.toUpperCase())}
              placeholder="Kode Booking"
              className="font-mono-num w-32 rounded-xl border px-3 py-2 text-xs font-bold uppercase outline-none"
              style={{
                backgroundColor: "var(--paper)",
                borderColor: "var(--border-ink)",
              }}
            />
            <button
              type="submit"
              className="sticker-btn rounded-xl px-3.5 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: "var(--biru-tinta)" }}
            >
              Check-in
            </button>
          </form>

          {isDemoLocal && (
            <>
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
            </>
          )}
        </div>
      </div>

      {adminMessage && (
        <div
          className="sticker-box rounded-2xl px-4 py-3 text-xs font-bold"
          style={{ borderColor: "var(--border-strong)" }}
        >
          {adminMessage}
        </div>
      )}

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
                <LiveRemainingTime state={st} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleAction(() => startSession(st.station.id, 60))}
                  className="sticker-btn rounded-xl py-2 text-xs font-bold"
                  style={{ backgroundColor: "var(--tosca)", color: "#1D1A2F" }}
                >
                  Mulai 60m
                </button>
                <button
                  type="button"
                  onClick={() => void handleAction(() => extendSession(st.station.id, 30))}
                  className="sticker-btn rounded-xl py-2 text-xs font-bold"
                  style={{ backgroundColor: "var(--kuning)", color: "#1D1A2F" }}
                >
                  +30 Menit
                </button>
                <button
                  type="button"
                  onClick={() => void handleAction(() => closeSession(st.station.id))}
                  className="sticker-btn rounded-xl py-2 text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--tomat)" }}
                >
                  Selesai
                </button>
                <button
                  type="button"
                  onClick={() => void handleAction(() => toggleStationActive(st.station.id))}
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
