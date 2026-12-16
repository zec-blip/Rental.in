"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { StationSheet } from "@/components/denah/StationSheet";
import ShinyText from "@/components/ui/ShinyText";
import SplitText from "@/components/ui/SplitText";
import { STATION_GAME_MAP } from "@/data/seed";
import { formatRupiah } from "@/lib/domain/codes";
import { STATUS_META } from "@/lib/domain/stationStatus";
import { useVenue } from "@/lib/realtime/VenueProvider";

function GameDetailContent() {
  const params = useParams<{ slug: string }>();
  const { nowMs, games, getComputedStates } = useVenue();
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    null
  );
  const game = games.find((g) => g.slug === params.slug);

  if (!game) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <h1 className="font-display text-3xl">Game Tidak Ditemukan</h1>
        <Link
          href="/game"
          className="sticker-btn mt-4 inline-block rounded-2xl px-5 py-2.5 text-sm font-bold"
          style={{ backgroundColor: "var(--kuning)", color: "#1D1A2F" }}
        >
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const states = getComputedStates();
  const matchingStations = states
    .filter((st) => (STATION_GAME_MAP[st.station.id] ?? []).includes(game.id))
    .sort((a, b) => {
      if (a.status === "kosong" && b.status !== "kosong") return -1;
      if (a.status !== "kosong" && b.status === "kosong") return 1;
      return a.station.price_per_hour - b.station.price_per_hour;
    });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <Link
        href="/game"
        className="inline-block text-xs font-bold underline"
      >
        ← Semua Game
      </Link>

      <div
        className="sticker-box relative overflow-hidden rounded-3xl p-6 text-white"
        style={{ backgroundColor: "#13151C" }}
      >
        {game.cover_url && (
          <Image
            src={game.cover_url}
            alt={game.title}
            fill
            unoptimized
            priority
            className="object-cover opacity-45"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/40" />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white px-3 py-0.5 text-xs font-bold text-[#0B0C10]">
              {game.platform}
            </span>
            <span className="font-mono-num rounded-full bg-black/50 px-3 py-0.5 text-xs font-bold backdrop-blur-sm">
              {game.players_min}–{game.players_max} Pemain · Usia{" "}
              {game.age_rating}
            </span>
          </div>

          <h1 className="font-display mt-4 text-3xl sm:text-5xl">
            <ShinyText
              text={game.title}
              color="#e2e8f0"
              shineColor="#ffffff"
              speed={2.2}
              shineWidth={45}
              trigger="loop"
            />
          </h1>
          <div className="mt-2">
            <SplitText
              text={game.blurb}
              tag="p"
              effect="blur"
              splitType="words"
              delay={30}
              duration={0.8}
              trigger="load"
              textAlign="left"
              color="rgba(255,255,255,0.9)"
              className="max-w-xl text-sm sm:text-base"
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/lobi/baru?game=${game.slug}`}
              className="sticker-btn rounded-full px-5 py-3 text-sm font-bold text-[#0B0C10]"
              style={{ backgroundColor: "var(--kuning)" }}
            >
              Ajak Teman Main Ini →
            </Link>
            <Link
              href="/denah"
              className="sticker-btn rounded-full bg-white/15 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm"
            >
              Cek di Denah Live
            </Link>
          </div>
        </div>
      </div>

      {/* Matching Stations (clickable, clean list) */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl">
            Meja yang Cocok ({matchingStations.length})
          </h2>
          <span className="text-xs text-slate-400">
            Ketuk meja untuk langsung booking
          </span>
        </div>
        <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#0F131C]">
          {matchingStations.map((st) => {
            const meta = STATUS_META[st.status];
            return (
              <button
                key={st.station.id}
                type="button"
                onClick={() => setSelectedStationId(st.station.id)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.04]"
              >
                <div>
                  <h3 className="font-display text-base text-white">
                    {st.station.name}
                  </h3>
                  <p className="font-mono-num text-xs font-semibold text-slate-400">
                    {formatRupiah(st.station.price_per_hour)}/jam · Lantai{" "}
                    {st.station.floor}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className="rounded-full px-3 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: meta.colorVar,
                      color:
                        meta.textDark || st.status === "kosong"
                          ? "#0B0F17"
                          : "#F8FAFC",
                    }}
                  >
                    {meta.label}
                  </span>
                  <span className="text-xs font-bold text-slate-400">→</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <StationSheet
        state={
          matchingStations.find((s) => s.station.id === selectedStationId) ??
          null
        }
        slotStartMs={nowMs}
        onClose={() => setSelectedStationId(null)}
      />
    </div>
  );
}

export default function GameDetailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Memuat game...</div>}>
      <GameDetailContent />
    </Suspense>
  );
}
