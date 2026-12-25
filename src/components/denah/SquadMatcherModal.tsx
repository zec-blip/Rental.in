"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { getPackagePrice, PLAY_PACKAGES } from "@/lib/domain/schedule";
import { useVenue } from "@/lib/realtime/VenueProvider";
import type { Game, StationComputedState } from "@/types/rentalin";

interface SquadMatcherModalProps {
  open: boolean;
  onClose: () => void;
  onSelectStation: (stationId: string) => void;
}

type SquadSizeOption = {
  id: string;
  label: string;
  sub: string;
  count: number;
  minCap: number;
};

const SQUAD_SIZES: SquadSizeOption[] = [
  { id: "duo", label: "1–2 Orang", sub: "Solo atau mabar berdua", count: 2, minCap: 2 },
  { id: "squad", label: "3–4 Orang", sub: "Pas buat 1 couch / VIP", count: 4, minCap: 4 },
  { id: "party", label: "5+ Orang", sub: "Rame-rame se-geng", count: 6, minCap: 5 },
];

const QUICK_GAME_SUGGESTIONS = [
  "EA FC / Bola",
  "Balapan",
  "Tekken / Fighting",
  "Co-op Santai",
  "Horor",
  "Board Game",
];

// Peta kata kunci bebas (bahasa sehari-hari / judul populer) ke genre di Rental.in
const KEYWORD_TO_GENRES: {
  keywords: string[];
  genres: string[];
  preferBoard?: boolean;
  preferCoop?: boolean;
  isCategoryQuery?: boolean;
}[] = [
  {
    keywords: [
      "balap",
      "balapan",
      "racing",
      "race",
      "mobil",
      "motor",
      "f1",
      "gran turismo",
      "need for speed",
      "nfs",
      "forza",
      "mario kart",
      "ctr",
      "drift",
    ],
    genres: ["Racing", "Sports"],
    isCategoryQuery: true,
  },
  {
    keywords: [
      "bola",
      "sepak bola",
      "futsal",
      "fifa",
      "fc",
      "efootball",
      "pes",
      "nba",
      "basket",
      "sports",
      "olahraga",
    ],
    genres: ["Sports"],
    isCategoryQuery: true,
  },
  {
    keywords: [
      "gelut",
      "berantem",
      "tarung",
      "fighting",
      "fight",
      "tekken",
      "mortal kombat",
      "street fighter",
      "naruto",
      "dragon ball",
      "ufc",
    ],
    genres: ["Fighting", "Action"],
    isCategoryQuery: true,
  },
  {
    keywords: [
      "horor",
      "horror",
      "hantu",
      "seram",
      "resident evil",
      "outlast",
      "silent hill",
      "zombie",
    ],
    genres: ["Horror", "Survival", "Action"],
    isCategoryQuery: true,
  },
  {
    keywords: [
      "coop",
      "co-op",
      "bareng",
      "party",
      "ketawa",
      "santai",
      "overcooked",
      "it takes two",
      "a way out",
      "moving out",
      "unravel",
    ],
    genres: ["Co-op", "Party", "Platformer", "Puzzle"],
    preferCoop: true,
    isCategoryQuery: true,
  },
  {
    keywords: [
      "board",
      "kartu",
      "uno",
      "monopoli",
      "catur",
      "strategy",
      "strategi",
      "meja",
    ],
    genres: ["Board", "Card", "Strategy", "Party"],
    preferBoard: true,
    isCategoryQuery: true,
  },
  {
    keywords: [
      "action",
      "aksi",
      "petualangan",
      "adventure",
      "story",
      "rpg",
      "open world",
      "gta",
      "wolverine",
      "spiderman",
      "spider-man",
      "god of war",
      "elden ring",
      "cyberpunk",
      "ghost",
      "assassin",
      "red dead",
      "rdr",
    ],
    genres: ["Action", "Adventure", "RPG", "Story"],
  },
];

function formatIdr(n: number) {
  return `Rp ${Math.round(n).toLocaleString("id-ID")}`;
}

interface QueryAnalysis {
  raw: string;
  normalized: string;
  directTitleMatches: Game[];
  inferredGenres: string[];
  preferBoard: boolean;
  preferCoop: boolean;
  isCategoryOnly: boolean;
  isMissingExactGame: boolean;
}

function analyzeGameQuery(rawQuery: string, games: Game[]): QueryAnalysis {
  const raw = rawQuery.trim();
  const normalized = raw.toLowerCase();

  if (!normalized) {
    return {
      raw,
      normalized,
      directTitleMatches: [],
      inferredGenres: [],
      preferBoard: false,
      preferCoop: false,
      isCategoryOnly: false,
      isMissingExactGame: false,
    };
  }

  const tokens = normalized.split(/\s+/).filter((t) => t.length >= 2);

  // Cek kecocokan langsung dengan judul, genre, atau blurb game yang ada di Rental.in
  const directTitleMatches = games.filter((g) => {
    const title = g.title.toLowerCase();
    if (title.includes(normalized)) return true;
    // Cocokkan jika semua token penting ada di judul (misal "fc 25" atau "tekken 8")
    if (tokens.length > 0 && tokens.every((t) => title.includes(t))) {
      return true;
    }
    return false;
  });

  const genreSet = new Set<string>();
  let preferBoard = false;
  let preferCoop = false;
  let matchedCategoryKeyword = false;

  for (const rule of KEYWORD_TO_GENRES) {
    const hit = rule.keywords.some((kw) => normalized.includes(kw));
    if (hit) {
      for (const g of rule.genres) genreSet.add(g);
      if (rule.preferBoard) preferBoard = true;
      if (rule.preferCoop) preferCoop = true;
      if (rule.isCategoryQuery) matchedCategoryKeyword = true;
    }
  }

  // Juga cek kalau user langsung mengetik nama genre game yang ada di database
  for (const g of games) {
    for (const gen of g.genre) {
      if (normalized.includes(gen.toLowerCase())) {
        genreSet.add(gen);
        matchedCategoryKeyword = true;
      }
    }
  }

  const isCategoryOnly =
    directTitleMatches.length === 0 &&
    matchedCategoryKeyword &&
    // Jika input singkat / umum seperti "balapan" atau "game balapan"
    tokens.length <= 3;

  const isMissingExactGame =
    normalized.length > 0 &&
    directTitleMatches.length === 0 &&
    !isCategoryOnly;

  return {
    raw,
    normalized,
    directTitleMatches,
    inferredGenres: Array.from(genreSet),
    preferBoard,
    preferCoop,
    isCategoryOnly,
    isMissingExactGame,
  };
}

function scoreGameForQuery(game: Game, analysis: QueryAnalysis): number {
  if (!analysis.normalized) return 0;
  let score = 0;

  if (analysis.directTitleMatches.some((m) => m.id === game.id)) {
    score += 30;
  }

  const gGenres = game.genre.map((g) => g.toLowerCase());
  for (const target of analysis.inferredGenres) {
    if (gGenres.some((g) => g.includes(target.toLowerCase()))) {
      score += 6;
    }
  }

  if (analysis.preferCoop && game.local_coop) score += 4;
  if (analysis.preferBoard && game.platform === "BOARD") score += 10;

  // Bonus jika blurb menyebut kata kunci dari query
  const blurbLower = game.blurb.toLowerCase();
  if (blurbLower.includes(analysis.normalized)) score += 4;

  return score;
}

export function SquadMatcherModal({
  open,
  onClose,
  onSelectStation,
}: SquadMatcherModalProps) {
  const { nowMs, games, stationGamesMap, getComputedStates } = useVenue();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState<1 | 2 | 3>(1);
  const [sizeId, setSizeId] = useState<string>("duo");
  const [gameQuery, setGameQuery] = useState<string>("");
  const [pkgId, setPkgId] = useState<string>(PLAY_PACKAGES[1]?.id ?? "chill-run");
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const selectedSize =
    SQUAD_SIZES.find((s) => s.id === sizeId) ?? SQUAD_SIZES[0];
  const selectedPkg =
    PLAY_PACKAGES.find((p) => p.id === pkgId) ?? PLAY_PACKAGES[1];

  const queryAnalysis = useMemo(
    () => analyzeGameQuery(gameQuery, games),
    [gameQuery, games]
  );

  const recommendations = useMemo(() => {
    const slotEndMs = nowMs + selectedPkg.minutes * 60000;
    const states = getComputedStates(nowMs, slotEndMs);
    const gameById = new Map(games.map((g) => [g.id, g]));

    const scored = states
      .filter((st) => st.station.is_active)
      .map((st: StationComputedState) => {
        const { station, status } = st;
        let score = 0;

        // Prioritas ketersediaan meja
        if (status === "kosong") score += 50;
        else if (status === "tinggal_10_menit") score += 25;
        else if (status === "dipegang") score += 10;
        else if (status === "perawatan") score -= 100;

        // Kecocokan kapasitas
        if (station.capacity >= selectedSize.minCap) {
          score += 20;
        } else {
          score -= 12;
        }

        if (selectedSize.count >= 4 && station.type === "vip") {
          score += 12;
        }

        // Kecocokan tipe meja dengan preferensi board game
        if (queryAnalysis.preferBoard) {
          score += station.type === "board" ? 35 : -20;
        } else if (queryAnalysis.normalized && station.type === "board") {
          score -= 20;
        }

        // Kecocokan game yang terpasang di meja ini
        const installedIds = stationGamesMap[station.id] ?? [];
        const installedGames = installedIds
          .map((id) => gameById.get(id))
          .filter((g): g is Game => Boolean(g));

        const matchedGames = installedGames
          .map((g) => ({ game: g, s: scoreGameForQuery(g, queryAnalysis) }))
          .filter((item) => item.s > 0)
          .sort((a, b) => b.s - a.s);

        // Bobot besar jika meja punya game atau genre yang dicari user
        const bestGameScore = matchedGames[0]?.s ?? 0;
        score += bestGameScore * 2 + Math.min(matchedGames.length, 3) * 6;

        const totalPrice = getPackagePrice(
          station.price_per_hour,
          selectedPkg.minutes
        );
        const splitPrice = Math.ceil(totalPrice / selectedSize.count);

        return {
          state: st,
          score,
          totalPrice,
          splitPrice,
          matchedGames:
            matchedGames.length > 0
              ? matchedGames.slice(0, 3).map((m) => m.game)
              : installedGames.slice(0, 3),
          hasExactOrGenreMatch: matchedGames.length > 0,
        };
      })
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 3);
  }, [
    nowMs,
    selectedPkg,
    selectedSize,
    queryAnalysis,
    games,
    stationGamesMap,
    getComputedStates,
  ]);

  const goToStep = (nextStep: 1 | 2 | 3) => {
    setStep(nextStep);
    setMaxUnlockedStep((prev) => (nextStep > prev ? nextStep : prev));
  };

  const handleReset = () => {
    setShowResult(false);
    setStep(1);
    setMaxUnlockedStep(1);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#060911]/80 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0F131C] shadow-2xl"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#7FE3FF]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                    Squad & Game Matcher
                  </span>
                  {!showResult && (
                    <span className="font-mono text-[11px] text-slate-400">
                      Langkah {step}/3
                    </span>
                  )}
                </div>
                <h2 className="font-display mt-1 text-xl font-bold text-white sm:text-2xl">
                  {showResult
                    ? "Rekomendasi Meja Buat Squad Kamu"
                    : "Cari Meja & Paket Paling Pas"}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup matcher"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {!showResult ? (
                <div className="space-y-5">
                  {/* Step progress pills — terkunci sampai user klik Lanjut */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { num: 1 as const, title: "1. Jumlah" },
                      { num: 2 as const, title: "2. Game" },
                      { num: 3 as const, title: "3. Durasi" },
                    ].map((s) => {
                      const unlocked = s.num <= maxUnlockedStep;
                      return (
                        <button
                          key={s.num}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            if (unlocked) setStep(s.num);
                          }}
                          className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition-all ${
                            step === s.num
                              ? "border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#7FE3FF]"
                              : step > s.num
                                ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
                                : unlocked
                                  ? "border-white/15 bg-white/[0.05] text-slate-200"
                                  : "cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-600"
                          }`}
                        >
                          {s.title}
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence mode="wait">
                    {step === 1 && (
                      <motion.div
                        key="step-1"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="space-y-3"
                      >
                        <p className="text-sm font-semibold text-slate-200">
                          Berapa orang yang bakal main bareng?
                        </p>
                        <div className="grid gap-3 sm:grid-cols-3">
                          {SQUAD_SIZES.map((opt) => {
                            const active = sizeId === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSizeId(opt.id)}
                                className={`rounded-2xl border p-4 text-left transition-all ${
                                  active
                                    ? "border-[#38BDF8] bg-[#38BDF8]/15 text-white"
                                    : "border-white/10 bg-[#141925] text-slate-300 hover:border-white/25"
                                }`}
                              >
                                <p className="font-display text-lg font-bold">
                                  {opt.label}
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                  {opt.sub}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}

                    {step === 2 && (
                      <motion.div
                        key="step-2"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="space-y-3.5"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-200">
                            Game apa yang mau kamu mainin?
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            Ketik judul game (misal: FC 25, Tekken 8, GTA 6,
                            Wolverine) atau jenis game (misal: balapan, bola,
                            horor, board game).
                          </p>
                        </div>

                        <input
                          type="text"
                          value={gameQuery}
                          onChange={(e) => setGameQuery(e.target.value)}
                          placeholder="Ketik judul game atau genre (opsional)..."
                          autoFocus
                          className="w-full rounded-2xl border border-white/15 bg-[#141925] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                        />

                        {/* Saran cepat */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-slate-400">
                            Contoh cepat:
                          </span>
                          {QUICK_GAME_SUGGESTIONS.map((sugg) => (
                            <button
                              key={sugg}
                              type="button"
                              onClick={() => setGameQuery(sugg)}
                              className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition-colors hover:border-[#38BDF8]/40 hover:text-white"
                            >
                              {sugg}
                            </button>
                          ))}
                        </div>

                        {/* Live status ketersediaan game */}
                        {queryAnalysis.normalized && (
                          <div
                            className={`rounded-2xl border px-4 py-3 text-xs ${
                              queryAnalysis.isMissingExactGame
                                ? "border-amber-400/35 bg-amber-500/10 text-amber-200"
                                : "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                            }`}
                          >
                            {queryAnalysis.directTitleMatches.length > 0 ? (
                              <p>
                                Tersedia di Rental.in:{" "}
                                <strong className="text-white">
                                  {queryAnalysis.directTitleMatches
                                    .slice(0, 3)
                                    .map((g) => g.title)
                                    .join(", ")}
                                </strong>
                                . Kami akan pilihkan meja yang sudah terpasang
                                game ini.
                              </p>
                            ) : queryAnalysis.isMissingExactGame ? (
                              <p>
                                Game{" "}
                                <strong className="text-white">
                                  &ldquo;{queryAnalysis.raw}&rdquo;
                                </strong>{" "}
                                belum tersedia di Rental.in saat ini.
                                {queryAnalysis.inferredGenres.length > 0
                                  ? ` Kami tetap carikan meja dengan game ${queryAnalysis.inferredGenres.slice(0, 2).join(" / ")} sebagai alternatif.`
                                  : " Kami tetap carikan meja terbaik yang tersedia."}
                              </p>
                            ) : (
                              <p>
                                Menemukan kategori{" "}
                                <strong className="text-white">
                                  {queryAnalysis.raw}
                                </strong>
                                . Kami akan rekomendasikan meja dengan game yang
                                paling cocok.
                              </p>
                            )}
                          </div>
                        )}
                      </motion.div>
                    )}

                    {step === 3 && (
                      <motion.div
                        key="step-3"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="space-y-3"
                      >
                        <p className="text-sm font-semibold text-slate-200">
                          Mau nge-push berapa lama?
                        </p>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {PLAY_PACKAGES.map((pkg) => {
                            const active = pkgId === pkg.id;
                            return (
                              <button
                                key={pkg.id}
                                type="button"
                                onClick={() => setPkgId(pkg.id)}
                                className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all ${
                                  active
                                    ? "border-[#38BDF8] bg-[#38BDF8]/15 text-white"
                                    : "border-white/10 bg-[#141925] text-slate-300 hover:border-white/25"
                                }`}
                              >
                                <div>
                                  <p className="font-display text-base font-bold">
                                    {pkg.name}
                                  </p>
                                  <p className="text-[11px] text-slate-400">
                                    {pkg.tagline}
                                  </p>
                                </div>
                                <span className="font-mono text-xs font-bold text-[#7FE3FF]">
                                  {pkg.hoursLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Summary pill */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#141925] px-4 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-slate-300">
                      <span className="rounded-lg bg-white/10 px-2 py-0.5 font-semibold text-white">
                        {selectedSize.label}
                      </span>
                      <span className="rounded-lg bg-white/10 px-2 py-0.5 font-semibold text-white">
                        {queryAnalysis.raw || "Semua Game"}
                      </span>
                      <span className="rounded-lg bg-[#38BDF8]/15 px-2 py-0.5 font-semibold text-[#7FE3FF]">
                        {selectedPkg.name} ({selectedPkg.hoursLabel})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="font-bold text-[#7FE3FF] underline-offset-2 hover:underline"
                    >
                      Ubah Kriteria
                    </button>
                  </div>

                  {/* Info jika game yang diminta tidak tersedia */}
                  {queryAnalysis.isMissingExactGame && (
                    <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                      Catatan: Game{" "}
                      <strong className="text-white">
                        &ldquo;{queryAnalysis.raw}&rdquo;
                      </strong>{" "}
                      tidak ada di katalog Rental.in. Berikut rekomendasi meja
                      {queryAnalysis.inferredGenres.length > 0
                        ? ` dengan game bergenre serupa (${queryAnalysis.inferredGenres.slice(0, 2).join(", ")})`
                        : " terbaik yang siap dimainkan"}
                      .
                    </div>
                  )}

                  {/* Top 3 Recommendations */}
                  <div className="space-y-3">
                    {recommendations.map((rec, idx) => {
                      const { station, status } = rec.state;
                      const isFree = status === "kosong";
                      return (
                        <div
                          key={station.id}
                          className={`rounded-2xl border p-4 transition-all ${
                            idx === 0
                              ? "border-[#38BDF8]/40 bg-gradient-to-br from-[#162033] to-[#111622]"
                              : "border-white/10 bg-[#141925]"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                {idx === 0 && (
                                  <span className="rounded-full bg-[#38BDF8] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0B0F17]">
                                    Paling Cocok
                                  </span>
                                )}
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                    isFree
                                      ? "bg-emerald-500/20 text-emerald-300"
                                      : "bg-amber-500/20 text-amber-300"
                                  }`}
                                >
                                  {isFree
                                    ? "Kosong Sekarang"
                                    : status === "tinggal_10_menit"
                                      ? "Segera Kosong"
                                      : "Sedang Terisi"}
                                </span>
                                <span className="font-mono text-[11px] text-slate-400">
                                  Lt. {station.floor} • {station.console ?? "Board"} • Kap. {station.capacity} org
                                </span>
                              </div>
                              <h3 className="font-display mt-1.5 text-lg font-bold text-white">
                                {station.name}
                              </h3>
                            </div>

                            <div className="text-right">
                              <p className="font-mono text-base font-extrabold text-[#CFE9FF]">
                                {formatIdr(rec.totalPrice)}
                              </p>
                              <p className="font-mono text-[11px] text-emerald-300">
                                ~{formatIdr(rec.splitPrice)} / orang
                              </p>
                            </div>
                          </div>

                          {rec.matchedGames.length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] text-slate-400">
                                {rec.hasExactOrGenreMatch
                                  ? "Game cocok:"
                                  : "Game terpasang:"}
                              </span>
                              {rec.matchedGames.map((g) => (
                                <span
                                  key={g.id}
                                  className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-200"
                                >
                                  {g.title}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="mt-3.5 flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectStation(station.id);
                              }}
                              className="rounded-full bg-[#CFE9FF] px-4 py-2 text-xs font-extrabold text-[#0B0F17] transition-transform hover:scale-[1.02]"
                            >
                              Pilih Meja Ini →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-white/10 bg-[#0B0E16] px-5 py-3.5 sm:px-6">
              {!showResult ? (
                <>
                  <button
                    type="button"
                    disabled={step === 1}
                    onClick={() =>
                      setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3) : 1))
                    }
                    className="rounded-full border border-white/10 px-4 py-2 text-xs font-bold text-slate-300 disabled:opacity-35"
                  >
                    ← Kembali
                  </button>
                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={() => goToStep((step + 1) as 1 | 2 | 3)}
                      className="rounded-full bg-[#CFE9FF] px-5 py-2 text-xs font-extrabold text-[#0B0F17]"
                    >
                      Lanjut →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowResult(true)}
                      className="rounded-full bg-[#38BDF8] px-5 py-2 text-xs font-extrabold text-[#0B0F17]"
                    >
                      Lihat Rekomendasi Meja →
                    </button>
                  )}
                </>
              ) : (
                <>
                  <span className="text-[11px] text-slate-400">
                    Estimasi patungan dihitung untuk {selectedSize.count} pemain.
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full border border-white/10 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/5"
                  >
                    Tutup
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
