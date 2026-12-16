"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import type { Game } from "@/types/rentalin";

interface TransitionState {
  game: Game;
  rect: { top: number; left: number; width: number; height: number };
  phase: "start" | "zoom" | "fade";
}

interface CardTransitionContextValue {
  openGameWithTransition: (game: Game, el: HTMLElement | null) => void;
}

const CardTransitionContext = createContext<CardTransitionContextValue>({
  openGameWithTransition: () => {},
});

export function CardTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [transition, setTransition] = useState<TransitionState | null>(null);

  const openGameWithTransition = useCallback(
    (game: Game, el: HTMLElement | null) => {
      const r = el?.getBoundingClientRect() ?? {
        top: window.innerHeight / 2 - 140,
        left: window.innerWidth / 2 - 100,
        width: 200,
        height: 280,
      };

      setTransition({
        game,
        rect: { top: r.top, left: r.left, width: r.width, height: r.height },
        phase: "start",
      });

      // Phase 1: Slow zoom out of frame (650ms)
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTransition((prev) => (prev ? { ...prev, phase: "zoom" } : null));
        });
      });

      // Navigate while fully zoomed at opacity 1
      setTimeout(() => {
        router.push(`/game/${game.slug}`);
      }, 600);

      // Phase 2: Slow gentle fade out (700ms)
      setTimeout(() => {
        setTransition((prev) => (prev ? { ...prev, phase: "fade" } : null));
      }, 680);

      setTimeout(() => {
        setTransition(null);
      }, 1420);
    },
    [router]
  );

  return (
    <CardTransitionContext.Provider value={{ openGameWithTransition }}>
      {children}

      {transition && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[100] pointer-events-none"
        >
          <div
            className="fixed overflow-hidden border border-white/20 shadow-2xl"
            style={{
              top: transition.phase === "start" ? transition.rect.top : 0,
              left: transition.phase === "start" ? transition.rect.left : 0,
              width:
                transition.phase === "start"
                  ? transition.rect.width
                  : "100vw",
              height:
                transition.phase === "start"
                  ? transition.rect.height
                  : "100dvh",
              borderRadius: transition.phase === "start" ? "24px" : "0px",
              opacity: transition.phase === "fade" ? 0 : 1,
              transform:
                transition.phase === "fade" ? "scale(1.06)" : "scale(1)",
              transition:
                "top 650ms cubic-bezier(0.22, 1, 0.36, 1), left 650ms cubic-bezier(0.22, 1, 0.36, 1), width 650ms cubic-bezier(0.22, 1, 0.36, 1), height 650ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 650ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 700ms ease-out",
              backgroundColor: "#0B0C10",
            }}
          >
            {transition.game.cover_url && (
              <Image
                src={transition.game.cover_url}
                alt={transition.game.title}
                fill
                unoptimized
                className="object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/55" />
          </div>
        </div>
      )}
    </CardTransitionContext.Provider>
  );
}

export function useCardTransition() {
  return useContext(CardTransitionContext);
}
