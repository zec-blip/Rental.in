"use client";

import Image from "next/image";
import { forwardRef } from "react";
import { PlatformBadge } from "@/components/game/PlatformBadge";
import { Kosi } from "@/components/ui/Kosi";
import type { Game } from "@/types/rentalin";

interface GameCardProps {
  game: Game;
  priority?: boolean;
  onClick?: (el: HTMLElement | null) => void;
  className?: string;
}

export const GameCard = forwardRef<HTMLDivElement, GameCardProps>(
  function GameCard({ game, priority = false, onClick, className = "" }, ref) {
    const platforms =
      game.platforms && game.platforms.length > 0
        ? game.platforms
        : [game.platform];
    const isTypography = game.cover_mode === "typography";

    return (
      <div
        ref={ref}
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        aria-label={onClick ? `Lihat detail ${game.title}` : undefined}
        onClick={onClick ? (e) => onClick(e.currentTarget) : undefined}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onClick(e.currentTarget);
                }
              }
            : undefined
        }
        className={`group relative aspect-[9/16] w-full overflow-hidden rounded-3xl text-left shadow-2xl transition-transform duration-300 hover:-translate-y-1 ${
          onClick ? "cursor-pointer" : ""
        } ${className}`}
      >
        {/* Clean Full-bleed 9:16 Art or Typography Poster */}
        {isTypography ? (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center"
            style={{ backgroundColor: game.accent }}
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                background:
                  "radial-gradient(circle at 50% 35%, #FFFFFF 0%, transparent 65%)",
              }}
            />
            <Kosi
              size={58}
              mood="happy"
              bg="#13151C"
              eyeColor="#38BDF8"
              className="relative z-10 drop-shadow-md"
            />
            <span className="font-bagel relative z-10 line-clamp-3 text-xl leading-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:text-2xl">
              {game.title}
            </span>
          </div>
        ) : (
          <Image
            src={game.cover_url}
            alt={game.title}
            fill
            sizes="(max-width:640px) 45vw, 220px"
            placeholder={game.blur ? "blur" : "empty"}
            blurDataURL={game.blur}
            priority={priority}
            draggable={false}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}

        {/* Corner Badges */}
        <span className="font-mono-num absolute top-3 left-3 z-10 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-extrabold text-[#0B0C10] shadow-sm">
          {game.players_min === game.players_max
            ? `${game.players_min}p`
            : `${game.players_min}–${game.players_max}p`}
        </span>

        {game.is_new && (
          <span className="absolute top-3 right-3 z-10 rounded-full bg-[#FFD60A] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0B0C10] shadow-sm">
            Baru
          </span>
        )}

        {/* Thin Subtle Feathered Blur at Bottom (no harsh cutoff) */}
        {!isTypography && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              WebkitMaskImage:
                "linear-gradient(to top, black 0%, rgba(0,0,0,0.82) 9%, rgba(0,0,0,0.42) 19%, rgba(0,0,0,0.12) 28%, transparent 36%)",
              maskImage:
                "linear-gradient(to top, black 0%, rgba(0,0,0,0.82) 9%, rgba(0,0,0,0.42) 19%, rgba(0,0,0,0.12) 28%, transparent 36%)",
            }}
          >
            <Image
              src={game.cover_url}
              alt=""
              fill
              sizes="(max-width:640px) 45vw, 220px"
              aria-hidden="true"
              draggable={false}
              className="scale-105 object-cover blur-sm"
            />
          </div>
        )}

        {/* Thin Feathered Bottom Gradient for Legibility */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%]"
          style={{
            background:
              "linear-gradient(to top, rgba(9, 10, 15, 0.76) 0%, rgba(9, 10, 15, 0.45) 36%, rgba(9, 10, 15, 0.14) 70%, rgba(9, 10, 15, 0) 100%)",
          }}
        />

        {/* Clean Title & Platform Badges Directly on Feathered Poster */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1.5 p-3.5 sm:p-4">
          <PlatformBadge platforms={platforms} />
          <h3 className="line-clamp-2 text-xs font-extrabold leading-snug text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-sm">
            {game.title}
          </h3>
        </div>
      </div>
    );
  }
);
