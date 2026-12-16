"use client";

import { useEffect, useMemo, useState } from "react";
import { GameCard } from "@/components/game/GameCard";
import { useCardTransition } from "@/components/ui/CardTransitionProvider";
import SplitText from "@/components/ui/SplitText";
import { useVenue } from "@/lib/realtime/VenueProvider";
import type { PlatformType } from "@/types/rentalin";

const PLATFORMS: { key: "ALL" | PlatformType; label: string }[] = [
  { key: "ALL", label: "Semua" },
  { key: "PS5", label: "PS5" },
  { key: "PS4", label: "PS4" },
  { key: "BOARD", label: "Board Game" },
];

export default function GameCatalogPage() {
  const { games } = useVenue();
  const { openGameWithTransition } = useCardTransition();
  const [platform, setPlatform] = useState<"ALL" | PlatformType>("ALL");
  const [rawQuery, setRawQuery] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQuery(rawQuery.trim().toLowerCase()), 200);
    return () => clearTimeout(timer);
  }, [rawQuery]);

  const filtered = useMemo(() => {
    return games.filter((g) => {
      const matchPlatform =
        platform === "ALL" ||
        g.platform === platform ||
        Boolean(g.platforms?.includes(platform));
      const matchQuery =
        !query ||
        g.title.toLowerCase().includes(query) ||
        g.genre.some((gen) => gen.toLowerCase().includes(query));
      return matchPlatform && matchQuery;
    });
  }, [games, platform, query]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <SplitText
          text="Katalog Game"
          tag="h1"
          effect="rise"
          splitType="words"
          delay={40}
          duration={0.8}
          trigger="load"
          textAlign="left"
          className="font-display text-3xl sm:text-4xl"
        />
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          {games.length} judul PS5, PS4, dan Board Game siap dimainkan di tempat.
        </p>
      </div>

      {/* Filter & Search */}
      <div className="sticker-box flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map((p) => {
            const active = platform === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setPlatform(p.key)}
                className="sticker-btn rounded-xl px-3.5 py-1.5 text-xs font-bold"
                style={{
                  backgroundColor: active
                    ? "var(--kuning)"
                    : "var(--paper)",
                  color: active ? "#0B0C10" : "var(--ink)",
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={rawQuery}
          onChange={(e) => setRawQuery(e.target.value)}
          placeholder="Cari judul atau genre..."
          className="w-full rounded-xl border px-3.5 py-2 text-xs font-semibold outline-none sm:w-64"
          style={{
            backgroundColor: "var(--paper)",
            borderColor: "var(--border-ink)",
          }}
        />
      </div>

      {/* Grid 9:16 GameCard */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {filtered.map((game) => (
          <GameCard
            key={game.id}
            game={game}
            onClick={(el) => openGameWithTransition(game, el)}
          />
        ))}
      </div>
    </div>
  );
}
