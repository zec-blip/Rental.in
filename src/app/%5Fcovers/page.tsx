"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { GameCard } from "@/components/game/GameCard";
import { useCardTransition } from "@/components/ui/CardTransitionProvider";
import coversGenerated from "@/data/covers.generated.json";
import { useVenue } from "@/lib/realtime/VenueProvider";

type GeneratedEntry = {
  cover_url: string;
  webp_url?: string;
  blur: string;
  cover_mode: "official_art" | "typography";
  edition: string;
  platforms: string[];
  source_url: string;
  credit: string;
  width: number;
  height: number;
  bytes: number;
  avif_bytes?: number;
  webp_bytes?: number;
};

const GENERATED = coversGenerated as Record<string, GeneratedEntry>;
const MAX_BYTES = 80 * 1024;

function isPass(meta?: GeneratedEntry) {
  if (!meta) return false;
  return (
    meta.width === 540 &&
    meta.height === 960 &&
    (meta.avif_bytes ?? meta.bytes) <= MAX_BYTES &&
    (meta.webp_bytes ?? 0) <= MAX_BYTES &&
    meta.blur.startsWith("data:image/webp;base64,")
  );
}

function hostOf(url?: string) {
  if (!url) return "—";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "—";
  }
}

function kb(bytes?: number) {
  return bytes ? (bytes / 1024).toFixed(1) : "—";
}

type ViewMode = "card" | "poster";
type CoverFilter = "all" | "official_art" | "typography";

export default function CoversInspectionPage() {
  const { games } = useVenue();
  const { openGameWithTransition } = useCardTransition();
  const [view, setView] = useState<ViewMode>("card");
  const [filter, setFilter] = useState<CoverFilter>("all");

  const stats = useMemo(() => {
    const metas = games.map((g) => GENERATED[g.slug]);
    const passCount = metas.filter(isPass).length;
    const official = metas.filter((m) => m?.cover_mode === "official_art").length;
    const typography = metas.filter((m) => m?.cover_mode === "typography").length;
    const maxKb = Math.max(
      0,
      ...metas.map((m) => (m?.avif_bytes ?? m?.bytes ?? 0) / 1024)
    );
    return { passCount, official, typography, maxKb };
  }, [games]);

  const filtered = useMemo(() => {
    return games.filter((g) => {
      if (filter === "all") return true;
      return GENERATED[g.slug]?.cover_mode === filter;
    });
  }, [games, filter]);

  const allPass = stats.passCount === games.length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
            /_covers · Visual QA
          </p>
          <h1 className="font-display mt-1 text-2xl sm:text-3xl">
            Inspeksi 66 Poster Game
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-400">
            9:16 · 540×960 · AVIF + WebP ≤ 80 KB · blur 24 px · official art
            atau kartu tipografi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 rounded-full border-2 border-[#1D1A2F] px-3 py-1 font-mono text-xs font-bold shadow-[2px_2px_0_0_#1D1A2F] ${
              allPass
                ? "bg-[#19B5A5] text-[#0B0C10]"
                : "bg-[#FF5A3C] text-[#FFF4DC]"
            }`}
          >
            {allPass ? "PASS" : "CEK LAGI"}
            <span className="font-mono-num">
              {stats.passCount}/{games.length}
            </span>
          </span>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-zinc-300">
            max {stats.maxKb.toFixed(1)} KB
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Total", String(games.length), "poster"],
          ["Official Art", String(stats.official), "key art resmi"],
          ["Tipografi", String(stats.typography), "board game"],
          ["Blur", `${stats.passCount}/${games.length}`, "24 px WebP"],
        ].map(([label, value, note]) => (
          <div
            key={label}
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5"
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              {label}
            </p>
            <p className="font-mono-num mt-0.5 text-xl font-bold text-zinc-100">
              {value}
            </p>
            <p className="text-[10px] text-zinc-500">{note}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
          {(
            [
              ["card", "Kartu"],
              ["poster", "Poster"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setView(value)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                view === value
                  ? "bg-[#FFF4DC] text-[#1D1A2F] shadow-[2px_2px_0_0_#1D1A2F]"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "Semua"],
              ["official_art", "Official"],
              ["typography", "Tipografi"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wide transition-colors ${
                filter === value
                  ? "border-[#FFC93C] bg-[#FFC93C] text-[#1D1A2F]"
                  : "border-white/15 text-zinc-400 hover:border-white/30 hover:text-zinc-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === "card" ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filtered.map((game, i) => {
            const meta = GENERATED[game.slug];
            const pass = isPass(meta);
            return (
              <div key={game.id} className="space-y-1.5">
                <GameCard
                  game={game}
                  priority={i < 6}
                  onClick={(el) => openGameWithTransition(game, el)}
                />
                <div className="space-y-0.5 px-1 font-mono text-[9px] leading-tight">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-bold text-zinc-200">
                      {game.slug}
                    </span>
                    <span
                      className={
                        pass
                          ? "shrink-0 text-[#19B5A5]"
                          : "shrink-0 text-[#FF5A3C]"
                      }
                    >
                      {pass ? "PASS" : "FAIL"}
                    </span>
                  </div>
                  <p className="truncate text-zinc-500">
                    {meta?.cover_mode ?? "—"} · {kb(meta?.avif_bytes ?? meta?.bytes)} KB ·{" "}
                    {meta?.edition ?? "—"}
                  </p>
                  <a
                    href={meta?.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate text-zinc-600 underline-offset-2 hover:text-zinc-300 hover:underline"
                    title={meta?.source_url}
                  >
                    {hostOf(meta?.source_url)}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filtered.map((game) => {
            const meta = GENERATED[game.slug];
            const pass = isPass(meta);
            return (
              <div key={game.id} className="space-y-1.5">
                <div className="overflow-hidden rounded-xl border-[2.5px] border-[#1D1A2F] bg-[#0B0C10] shadow-[4px_5px_0_0_#1D1A2F]">
                  <Image
                    src={game.cover_url}
                    alt={`Poster ${game.title}`}
                    width={540}
                    height={960}
                    sizes="(max-width:640px) 45vw, 220px"
                    placeholder={game.blur ? "blur" : "empty"}
                    blurDataURL={game.blur}
                    className="h-auto w-full"
                  />
                </div>
                <div className="space-y-0.5 px-1 font-mono text-[9px] leading-tight">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-bold text-zinc-200">
                      {game.slug}
                    </span>
                    <span
                      className={
                        pass
                          ? "shrink-0 text-[#19B5A5]"
                          : "shrink-0 text-[#FF5A3C]"
                      }
                    >
                      {pass ? "PASS" : "FAIL"}
                    </span>
                  </div>
                  <p className="truncate text-zinc-500">
                    540×960 · AVIF {kb(meta?.avif_bytes ?? meta?.bytes)} KB ·
                    WebP {kb(meta?.webp_bytes)} KB
                  </p>
                  <p className="truncate text-zinc-600">
                    {meta?.edition ?? "—"} · {hostOf(meta?.source_url)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-white/10 pt-4 font-mono text-[10px] leading-relaxed text-zinc-500">
        <p>
          Sumber: PlayStation Store / PlayStation Blog / EA / 2K / Rockstar /
          Activision. Board game memakai kartu tipografi Bagel Fat One + Kosi.
        </p>
        <p className="mt-1">
          Jalankan <span className="text-zinc-300">npm.cmd run covers:build</span>{" "}
          lalu <span className="text-zinc-300">npm.cmd run covers:check</span>.
        </p>
      </div>
    </div>
  );
}
