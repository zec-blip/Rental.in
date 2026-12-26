"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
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

const STAFF_ACTIONS = [
  {
    key: "stik_tambahan",
    label: "Stik tambahan",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 11h4M8 9v4M15 12h.01M18 10h.01" />
        <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258A4 4 0 0 0 17.32 5Z" />
      </svg>
    ),
  },
  {
    key: "ganti_game",
    label: "Ganti game",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    ),
  },
  {
    key: "kendala_teknis",
    label: "Masalah TV/suara",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="4" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 18v3" />
      </svg>
    ),
  },
  {
    key: "panggil_staf",
    label: "Panggil staf",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
] as const;

function formatCountdown(ms: number) {
  if (ms <= 0) return "00:00:00";
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function getRequestStatusMeta(status: string): { label: string; cls: string } {
  const s = status.toLowerCase();
  if (s === "done" || s === "completed" || s === "selesai") {
    return { label: "Selesai", cls: "text-emerald-400" };
  }
  if (s === "in_progress" || s === "processing" || s === "diproses") {
    return { label: "Diproses", cls: "text-[#FFD60A]" };
  }
  return { label: "Terkirim", cls: "text-[#38BDF8]" };
}

export function SessionCompanionPanel({
  booking,
  stationName,
}: {
  booking: StationBookingSlot;
  stationName: string;
}) {
  const nowMs = useVenueClock();
  const { games } = useVenue();

  const [requests, setRequests] = useState<StaffRequestItem[]>([]);
  const [matches, setMatches] = useState<MatchRecordItem[]>([]);
  const [disconnected, setDisconnected] = useState(false);

  // Staff call state (never reset on realtime update)
  const [selectedStaffKey, setSelectedStaffKey] = useState<string | null>(null);
  const [staffNote, setStaffNote] = useState("");
  const [busyStaff, setBusyStaff] = useState(false);
  const [staffFeedback, setStaffFeedback] = useState<string | null>(null);

  // Scoreboard state (never reset on realtime update)
  const defaultGame = useMemo(() => {
    const matched = games.find((g) => g.id === booking.game_id);
    return matched?.title ?? games[0]?.title ?? "EA SPORTS FC 25";
  }, [games, booking.game_id]);

  const [gameTitle, setGameTitle] = useState<string>("");
  const [playerA, setPlayerA] = useState("Pemain 1");
  const [playerB, setPlayerB] = useState("Pemain 2");
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [busyMatch, setBusyMatch] = useState(false);
  const [busyUndo, setBusyUndo] = useState(false);
  const [matchFeedback, setMatchFeedback] = useState<string | null>(null);

  const effectiveGameTitle = gameTitle || defaultGame;
  const gameOptions = useMemo(() => {
    const titles = games.map((g) => g.title);
    if (!titles.includes(effectiveGameTitle)) titles.unshift(effectiveGameTitle);
    return Array.from(new Set(titles));
  }, [games, effectiveGameTitle]);

  const loadCompanion = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/session-companion?code=${encodeURIComponent(booking.code)}`,
        { cache: "no-store" }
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

  const loadRef = useRef(loadCompanion);
  useEffect(() => {
    loadRef.current = loadCompanion;
  }, [loadCompanion]);

  // Initial load + Supabase Realtime + 10s fallback polling (no "Live" indicator!)
  useEffect(() => {
    if (booking.status !== "checked_in") return;
    void loadRef.current();

    const pollId = window.setInterval(() => {
      void loadRef.current();
    }, 10000);

    if (!isSupabaseConfigured()) {
      return () => window.clearInterval(pollId);
    }

    const sb = getSupabaseBrowserClient();
    if (!sb) {
      return () => window.clearInterval(pollId);
    }

    const channel = sb
      .channel(`session-companion-${booking.code}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "staff_requests" },
        () => void loadRef.current()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "match_records" },
        () => void loadRef.current()
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setDisconnected(false);
          void loadRef.current();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setDisconnected(true);
        }
      });

    return () => {
      window.clearInterval(pollId);
      void sb.removeChannel(channel);
    };
  }, [booking.status, booking.code]);

  // Tally wins & draws from match history
  const standings = useMemo(() => {
    let winsA = 0;
    let winsB = 0;
    let draws = 0;
    const nameA = (playerA.trim() || "Pemain 1").toLowerCase();
    const nameB = (playerB.trim() || "Pemain 2").toLowerCase();
    for (const m of matches) {
      if (m.score_a === m.score_b) {
        draws += 1;
      } else if (m.score_a > m.score_b) {
        if (m.player_a.toLowerCase() === nameB) winsB += 1;
        else winsA += 1;
      } else {
        if (m.player_b.toLowerCase() === nameA) winsA += 1;
        else winsB += 1;
      }
    }
    return { winsA, winsB, draws };
  }, [matches, playerA, playerB]);

  // Strictly gated: only appears after admin check-in
  if (booking.status !== "checked_in") {
    return null;
  }

  const startMs = new Date(booking.start_at).getTime();
  const endMs = new Date(booking.end_at).getTime();
  const totalMs = Math.max(1, endMs - startMs);
  const remainingMs = Math.max(0, endMs - nowMs);
  const progressPct = Math.min(100, Math.max(0, ((totalMs - remainingMs) / totalMs) * 100));
  const isLastTenMin = remainingMs > 0 && remainingMs <= 10 * 60 * 1000;

  async function handleSendStaffRequest() {
    if (!selectedStaffKey || busyStaff) return;
    setBusyStaff(true);
    setStaffFeedback(null);
    try {
      const res = await fetch("/api/session-companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "staff_request",
          bookingCode: booking.code,
          requestType: selectedStaffKey,
          note: staffNote.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setStaffFeedback(data.error ?? "Gagal mengirim permintaan.");
        return;
      }
      setStaffNote("");
      setSelectedStaffKey(null);
      setStaffFeedback("Permintaan terkirim.");
      await loadCompanion();
    } catch {
      setStaffFeedback("Gagal menghubungi server.");
    } finally {
      setBusyStaff(false);
    }
  }

  async function handleFinishMatch() {
    if (busyMatch) return;
    setBusyMatch(true);
    setMatchFeedback(null);
    try {
      const res = await fetch("/api/session-companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "match_record",
          bookingCode: booking.code,
          gameTitle: effectiveGameTitle,
          playerA: (playerA.trim() || "Pemain 1").slice(0, 16),
          scoreA,
          playerB: (playerB.trim() || "Pemain 2").slice(0, 16),
          scoreB,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setMatchFeedback(data.error ?? "Gagal menyimpan hasil.");
        return;
      }
      setScoreA(0);
      setScoreB(0);
      setMatchFeedback("Hasil pertandingan tersimpan.");
      await loadCompanion();
    } catch {
      setMatchFeedback("Gagal menyimpan hasil.");
    } finally {
      setBusyMatch(false);
    }
  }

  async function handleUndoLastMatch() {
    const latest = matches[0];
    if (!latest || busyUndo) return;
    setBusyUndo(true);
    setMatchFeedback(null);
    try {
      const res = await fetch(
        `/api/session-companion?code=${encodeURIComponent(booking.code)}&matchId=${encodeURIComponent(latest.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        setMatchFeedback("Gagal mengurungkan catatan.");
        return;
      }
      await loadCompanion();
    } finally {
      setBusyUndo(false);
    }
  }

  const openTypes = new Set(
    requests
      .filter((r) => r.status !== "done" && r.status !== "completed" && r.status !== "selesai")
      .map((r) => r.request_type)
  );

  return (
    <div className="mt-6 border-t border-white/15 pt-5 text-left">
      {/* Only shown if connection drops */}
      {disconnected && (
        <p className="mb-4 rounded-lg bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200">
          Koneksi terputus — menyambung ulang...
        </p>
      )}

      {/* 1. Station Name + Large Countdown + Progress Bar */}
      <div className="pb-5">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          {stationName}
        </p>
        <p
          className={`mt-1 font-mono text-4xl font-extrabold tabular-nums tracking-tight ${
            isLastTenMin ? "text-[#FFD60A]" : "text-white"
          }`}
        >
          {formatCountdown(remainingMs)}
        </p>
        <p className="mt-0.5 text-xs text-slate-400">
          {isLastTenMin ? "10 menit terakhir — bersiap menyelesaikan sesi" : "Sisa waktu bermain"}
        </p>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isLastTenMin ? "bg-[#FFD60A]" : "bg-[#38BDF8]"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 2. Food shortcut row */}
      <div className="border-t border-white/10 py-4">
        <Link
          href={`/makanan?booking=${encodeURIComponent(booking.code)}`}
          className="flex min-h-[44px] items-center justify-between text-sm font-extrabold text-[#FFD60A] transition-opacity hover:opacity-85"
        >
          <span>Pesan makanan ke meja ini</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* 3. Panggil staf (4 icon rows, tap -> optional note -> send) */}
      <div className="border-t border-white/10 py-5">
        <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
          Panggil staf
        </p>

        <div className="divide-y divide-white/[0.08]">
          {STAFF_ACTIONS.map((act) => {
            const isSelected = selectedStaffKey === act.key;
            const isAlreadyOpen = openTypes.has(act.key);
            return (
              <div key={act.key}>
                <button
                  type="button"
                  disabled={isAlreadyOpen}
                  onClick={() => {
                    setStaffFeedback(null);
                    setSelectedStaffKey(isSelected ? null : act.key);
                  }}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left text-sm font-bold text-white transition-colors hover:text-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="flex items-center gap-3">
                    <span className="text-slate-400">{act.icon}</span>
                    <span>{act.label}</span>
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    {isAlreadyOpen ? "Sedang diproses" : isSelected ? "Tutup" : "Pilih"}
                  </span>
                </button>

                {isSelected && !isAlreadyOpen && (
                  <div className="flex flex-col gap-2 pb-3 pt-1 sm:flex-row">
                    <input
                      type="text"
                      maxLength={200}
                      value={staffNote}
                      onChange={(e) => setStaffNote(e.target.value)}
                      placeholder="Catatan opsional (misal: stik kiri agak drift)"
                      className="h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-[#0B0F17] px-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#38BDF8]"
                    />
                    <button
                      type="button"
                      disabled={busyStaff}
                      onClick={() => void handleSendStaffRequest()}
                      className="h-11 shrink-0 cursor-pointer rounded-xl bg-[#38BDF8] px-5 text-xs font-extrabold text-[#0B0F17] disabled:opacity-50"
                    >
                      {busyStaff ? "Mengirim..." : "Kirim"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {staffFeedback && (
          <p className="mt-2 text-xs font-semibold text-[#7FE3FF]">{staffFeedback}</p>
        )}

        {requests.length > 0 && (
          <div className="mt-3 divide-y divide-white/[0.06] border-t border-white/10 pt-2">
            {requests.slice(0, 5).map((r) => {
              const meta = getRequestStatusMeta(r.status);
              const label =
                STAFF_ACTIONS.find((a) => a.key === r.request_type)?.label ?? r.request_type;
              return (
                <div key={r.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <span className="min-w-0 truncate text-slate-300">
                    {label}
                    {r.note ? ` · ${r.note}` : ""}
                  </span>
                  <span className={`shrink-0 font-bold ${meta.cls}`}>{meta.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Skor Mabar (Scoreboard style, no card nesting) */}
      <div className="border-t border-white/10 pt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
            Skor mabar
          </p>
          <select
            aria-label="Pilih game"
            value={effectiveGameTitle}
            onChange={(e) => setGameTitle(e.target.value)}
            className="h-9 max-w-[200px] rounded-lg border border-white/15 bg-[#0B0F17] px-2.5 text-xs font-bold text-white outline-none focus:border-[#38BDF8]"
          >
            {gameOptions.map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
          </select>
        </div>

        {/* Scoreboard Grid */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2 text-center">
          {/* Player A */}
          <div className="space-y-2">
            <input
              type="text"
              maxLength={16}
              value={playerA}
              onChange={(e) => setPlayerA(e.target.value)}
              aria-label="Nama pemain kiri"
              className="w-full bg-transparent text-center text-sm font-extrabold text-white outline-none border-b border-white/15 pb-1 focus:border-[#38BDF8]"
            />
            <p className="font-mono text-5xl font-extrabold tabular-nums text-white">
              {scoreA}
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <button
                type="button"
                aria-label="Kurangi skor kiri"
                onClick={() => setScoreA((v) => Math.max(0, v - 1))}
                className="h-11 w-11 cursor-pointer rounded-xl bg-white/10 text-xl font-bold text-white active:scale-95"
              >
                −
              </button>
              <button
                type="button"
                aria-label="Tambah skor kiri"
                onClick={() => setScoreA((v) => v + 1)}
                className="h-11 w-11 cursor-pointer rounded-xl bg-[#38BDF8] text-xl font-extrabold text-[#0B0F17] active:scale-95"
              >
                +
              </button>
            </div>
          </div>

          <span className="font-mono text-2xl font-bold text-slate-600">:</span>

          {/* Player B */}
          <div className="space-y-2">
            <input
              type="text"
              maxLength={16}
              value={playerB}
              onChange={(e) => setPlayerB(e.target.value)}
              aria-label="Nama pemain kanan"
              className="w-full bg-transparent text-center text-sm font-extrabold text-white outline-none border-b border-white/15 pb-1 focus:border-[#FFD60A]"
            />
            <p className="font-mono text-5xl font-extrabold tabular-nums text-white">
              {scoreB}
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <button
                type="button"
                aria-label="Kurangi skor kanan"
                onClick={() => setScoreB((v) => Math.max(0, v - 1))}
                className="h-11 w-11 cursor-pointer rounded-xl bg-white/10 text-xl font-bold text-white active:scale-95"
              >
                −
              </button>
              <button
                type="button"
                aria-label="Tambah skor kanan"
                onClick={() => setScoreB((v) => v + 1)}
                className="h-11 w-11 cursor-pointer rounded-xl bg-[#FFD60A] text-xl font-extrabold text-[#0B0F17] active:scale-95"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={busyMatch}
          onClick={() => void handleFinishMatch()}
          className="mt-4 h-11 w-full cursor-pointer rounded-xl bg-white/12 text-sm font-extrabold text-white transition-colors hover:bg-white/20 disabled:opacity-50"
        >
          {busyMatch ? "Menyimpan..." : "Selesai pertandingan"}
        </button>

        {matchFeedback && (
          <p className="mt-2 text-center text-xs font-semibold text-emerald-400">
            {matchFeedback}
          </p>
        )}

        {/* Standings & History */}
        {matches.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-300">
                {playerA || "Pemain 1"} <strong className="font-mono text-[#38BDF8]">{standings.winsA}</strong>
                {" · "}Seri <strong className="font-mono text-white">{standings.draws}</strong>
                {" · "}
                {playerB || "Pemain 2"} <strong className="font-mono text-[#FFD60A]">{standings.winsB}</strong>
              </span>
              <button
                type="button"
                disabled={busyUndo}
                onClick={() => void handleUndoLastMatch()}
                className="cursor-pointer text-xs font-bold text-rose-300 hover:underline disabled:opacity-50"
              >
                {busyUndo ? "..." : "Urungkan"}
              </button>
            </div>

            <div className="divide-y divide-white/[0.06] text-xs">
              {matches.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="truncate text-slate-400">{m.game_title}</span>
                  <span className="shrink-0 font-mono font-bold text-white">
                    {m.player_a} {m.score_a} – {m.score_b} {m.player_b}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
