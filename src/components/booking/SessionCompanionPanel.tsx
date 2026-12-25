"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useVenue, useVenueClock } from "@/lib/realtime/VenueProvider";
import type { StationBookingSlot } from "@/types/rentalin";

interface StaffRequestItem {
  id: string;
  request_type: string;
  note?: string | null;
  status: string;
  created_at: string;
}

interface MatchRecordItem {
  id: string;
  game_title: string;
  player_a: string;
  score_a: number;
  player_b: string;
  score_b: number;
  created_at: string;
}

const STAFF_QUICK_ACTIONS = [
  { key: "stik_tambahan", label: "Minta Stik Tambahan" },
  { key: "ganti_game", label: "Bantu Ganti Game" },
  { key: "kendala_teknis", label: "Kendala TV / Audio" },
  { key: "panggil_staf", label: "Panggil Staf ke Meja" },
];

function formatCountdown(ms: number) {
  if (ms <= 0) return "00:00:00";
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function SessionCompanionPanel({
  booking,
  stationName,
}: {
  booking: StationBookingSlot;
  stationName: string;
}) {
  const nowMs = useVenueClock();
  const { refreshVenueData } = useVenue();

  const [requests, setRequests] = useState<StaffRequestItem[]>([]);
  const [matches, setMatches] = useState<MatchRecordItem[]>([]);
  const [busyExtend, setBusyExtend] = useState<30 | 60 | null>(null);
  const [busyStaff, setBusyStaff] = useState<string | null>(null);
  const [staffNote, setStaffNote] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Match score form
  const [gameTitle, setGameTitle] = useState("EA SPORTS FC 25");
  const [playerA, setPlayerA] = useState("Player 1");
  const [scoreA, setScoreA] = useState("0");
  const [playerB, setPlayerB] = useState("Player 2");
  const [scoreB, setScoreB] = useState("0");
  const [busyMatch, setBusyMatch] = useState(false);
  const [copiedRecap, setCopiedRecap] = useState(false);

  const loadCompanion = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/session-companion?code=${encodeURIComponent(booking.code)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok) {
        setRequests(data.requests ?? []);
        setMatches(data.matches ?? []);
      }
    } catch {
      // ignore transient network errors
    }
  }, [booking.code]);

  useEffect(() => {
    if (booking.status !== "checked_in") return;
    let active = true;
    fetch(`/api/session-companion?code=${encodeURIComponent(booking.code)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok) {
          setRequests(data.requests ?? []);
          setMatches(data.matches ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [booking.status, booking.code]);

  // Strictly gated: only appears after admin check-in ACC
  if (booking.status !== "checked_in") {
    return null;
  }

  const endMs = new Date(booking.end_at).getTime();
  const remainingMs = Math.max(0, endMs - nowMs);
  const isAlmostDone = remainingMs > 0 && remainingMs <= 10 * 60 * 1000;

  async function handleExtend(extraMinutes: 30 | 60) {
    setBusyExtend(extraMinutes);
    setFeedback(null);
    try {
      const res = await fetch("/api/bookings/extend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingCode: booking.code,
          extraMinutes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback(data.error ?? "Gagal memperpanjang sesi.");
        return;
      }
      setFeedback(
        `Berhasil tambah +${extraMinutes} menit! Tambahan biaya Rp ${Number(data.extraAmount ?? 0).toLocaleString("id-ID")} (bayar di kasir saat selesai).`
      );
      await refreshVenueData();
    } catch {
      setFeedback("Koneksi bermasalah saat memperpanjang waktu.");
    } finally {
      setBusyExtend(null);
    }
  }

  async function handleStaffRequest(requestType: string) {
    setBusyStaff(requestType);
    setFeedback(null);
    try {
      const res = await fetch("/api/session-companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "staff_request",
          bookingCode: booking.code,
          requestType,
          note: staffNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback(data.error ?? "Gagal mengirim permintaan ke staf.");
        return;
      }
      setStaffNote("");
      setFeedback("Permintaan terkirim! Staf segera menuju mejamu.");
      await loadCompanion();
    } catch {
      setFeedback("Gagal menghubungi server.");
    } finally {
      setBusyStaff(null);
    }
  }

  async function handleAddMatch(e: React.FormEvent) {
    e.preventDefault();
    setBusyMatch(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/session-companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "match_record",
          bookingCode: booking.code,
          gameTitle: gameTitle.trim() || "Mabar",
          playerA: playerA.trim() || "P1",
          scoreA: Number(scoreA) || 0,
          playerB: playerB.trim() || "P2",
          scoreB: Number(scoreB) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback(data.error ?? "Gagal menyimpan skor mabar.");
        return;
      }
      setScoreA("0");
      setScoreB("0");
      await loadCompanion();
    } catch {
      setFeedback("Gagal menyimpan skor.");
    } finally {
      setBusyMatch(false);
    }
  }

  function handleCopyRecap() {
    if (matches.length === 0) return;
    const lines = matches.map(
      (m, idx) =>
        `${idx + 1}. [${m.game_title}] ${m.player_a} ${m.score_a} - ${m.score_b} ${m.player_b}`
    );
    const text = `Rekap Mabar Rental.in (${stationName} · ${booking.code}):\n${lines.join("\n")}`;
    navigator.clipboard?.writeText(text);
    setCopiedRecap(true);
    setTimeout(() => setCopiedRecap(false), 2000);
  }

  return (
    <div className="mt-5 space-y-4 rounded-2xl border border-emerald-400/25 bg-[#0F1623] p-4 sm:p-5">
      {/* Live session header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Sesi Meja Aktif
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              {stationName}
            </span>
          </div>
          <h3 className="font-display mt-1 text-lg font-bold text-white">
            Pendamping Sesi Meja
          </h3>
        </div>

        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Sisa Waktu Main
          </p>
          <p
            className={`font-mono text-xl font-extrabold ${
              isAlmostDone ? "text-amber-300" : "text-[#CFE9FF]"
            }`}
          >
            {formatCountdown(remainingMs)}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-3.5 py-2.5 text-xs font-medium text-[#CFE9FF]">
          {feedback}
        </div>
      )}

      {/* Extend Time + Tal.Food Shortcut */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#141925] p-3.5">
          <p className="text-xs font-bold text-white">Perpanjang Waktu Main</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Tambah durasi langsung tanpa perlu pindah meja.
          </p>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              disabled={busyExtend !== null}
              onClick={() => handleExtend(30)}
              className="flex-1 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/15 py-2 text-xs font-extrabold text-[#7FE3FF] hover:bg-[#38BDF8]/25 disabled:opacity-50"
            >
              {busyExtend === 30 ? "Memproses..." : "+30 Menit"}
            </button>
            <button
              type="button"
              disabled={busyExtend !== null}
              onClick={() => handleExtend(60)}
              className="flex-1 rounded-xl bg-[#CFE9FF] py-2 text-xs font-extrabold text-[#0B0F17] disabled:opacity-50"
            >
              {busyExtend === 60 ? "Memproses..." : "+1 Jam"}
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#141925] p-3.5">
          <div>
            <p className="text-xs font-bold text-white">
              Laper atau Haus Saat Main?
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Pesan snack & minuman langsung ke {stationName}.
            </p>
          </div>
          <Link
            href={`/makanan?booking=${encodeURIComponent(booking.code)}`}
            className="mt-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FDE047] px-4 py-2 text-xs font-extrabold text-[#0B0F17] transition-transform hover:scale-[1.01]"
          >
            <span>Pesan Tal.Food ke Meja →</span>
          </Link>
        </div>
      </div>

      {/* Quick Staff Call */}
      <div className="rounded-xl border border-white/10 bg-[#141925] p-3.5">
        <p className="text-xs font-bold text-white">Panggil Staf Cepat</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {STAFF_QUICK_ACTIONS.map((act) => (
            <button
              key={act.key}
              type="button"
              disabled={busyStaff !== null}
              onClick={() => handleStaffRequest(act.key)}
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-slate-200 hover:border-[#38BDF8]/40 hover:bg-[#38BDF8]/10 disabled:opacity-50"
            >
              {busyStaff === act.key ? "Mengirim..." : act.label}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={staffNote}
          onChange={(e) => setStaffNote(e.target.value)}
          placeholder="Catatan opsional untuk staf (misal: stik kiri agak drift)"
          className="mt-2.5 w-full rounded-xl border border-white/10 bg-[#0B0E16] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#38BDF8]/50 focus:outline-none"
        />
        {requests.length > 0 && (
          <div className="mt-2.5 space-y-1 border-t border-white/10 pt-2">
            {requests.slice(0, 3).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between text-[11px] text-slate-400"
              >
                <span>
                  {STAFF_QUICK_ACTIONS.find((a) => a.key === r.request_type)
                    ?.label ?? r.request_type}
                  {r.note ? ` · "${r.note}"` : ""}
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#7FE3FF]">
                  {r.status === "done" ? "Selesai" : "Menunggu"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Kartu Skor Mabar */}
      <div className="rounded-xl border border-white/10 bg-[#141925] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-white">Kartu Skor Mabar</p>
          {matches.length > 0 && (
            <button
              type="button"
              onClick={handleCopyRecap}
              className="text-[11px] font-bold text-[#7FE3FF] hover:underline"
            >
              {copiedRecap ? "Tersalin ✓" : "Salin Rekap Skor"}
            </button>
          )}
        </div>

        <form onSubmit={handleAddMatch} className="mt-2.5 space-y-2">
          <input
            type="text"
            value={gameTitle}
            onChange={(e) => setGameTitle(e.target.value)}
            placeholder="Nama Game (misal: FC 25 / Tekken 8)"
            className="w-full rounded-xl border border-white/10 bg-[#0B0E16] px-3 py-1.5 text-xs text-white focus:border-[#38BDF8]/50 focus:outline-none"
          />
          <div className="grid grid-cols-5 gap-2">
            <input
              type="text"
              value={playerA}
              onChange={(e) => setPlayerA(e.target.value)}
              placeholder="Pemain A"
              className="col-span-2 rounded-xl border border-white/10 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white focus:outline-none"
            />
            <div className="col-span-1 flex items-center gap-1">
              <input
                type="number"
                min={0}
                value={scoreA}
                onChange={(e) => setScoreA(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0B0E16] px-1.5 py-1.5 text-center font-mono text-xs text-white focus:outline-none"
              />
              <span className="text-xs text-slate-400">-</span>
              <input
                type="number"
                min={0}
                value={scoreB}
                onChange={(e) => setScoreB(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0B0E16] px-1.5 py-1.5 text-center font-mono text-xs text-white focus:outline-none"
              />
            </div>
            <input
              type="text"
              value={playerB}
              onChange={(e) => setPlayerB(e.target.value)}
              placeholder="Pemain B"
              className="col-span-2 rounded-xl border border-white/10 bg-[#0B0E16] px-2.5 py-1.5 text-xs text-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busyMatch}
            className="w-full rounded-xl border border-white/15 bg-white/10 py-1.5 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-50"
          >
            {busyMatch ? "Menyimpan..." : "+ Catat Skor Pertandingan"}
          </button>
        </form>

        {matches.length > 0 && (
          <div className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5">
            {matches.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-lg bg-[#0B0E16] px-3 py-1.5 text-xs"
              >
                <span className="truncate text-[11px] text-slate-400">
                  {m.game_title}
                </span>
                <span className="font-mono font-bold text-white">
                  {m.player_a} {m.score_a} - {m.score_b} {m.player_b}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

