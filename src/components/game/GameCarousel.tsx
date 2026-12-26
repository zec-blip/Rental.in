"use client";

import { memo, useCallback, useEffect, useRef } from "react";
import { GameCard } from "@/components/game/GameCard";
import { useCardTransition } from "@/components/ui/CardTransitionProvider";
import type { Game } from "@/types/rentalin";

interface GameCarouselProps {
  games: Game[];
}

const CARD_SPACING = 205;

export const GameCarousel = memo(function GameCarousel({ games }: GameCarouselProps) {
  const { openGameWithTransition } = useCardTransition();
  const total = games.length;
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const posRef = useRef(0);
  const velRef = useRef(0);
  const draggingRef = useRef(false);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const autoPauseUntilRef = useRef(0);
  const lastTickIdxRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const ensureAudio = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (Ctx) audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current?.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const playCardTick = useCallback(() => {
    if (
      typeof window !== "undefined" &&
      (window.innerWidth < 768 || window.matchMedia?.("(pointer: coarse)").matches)
    ) {
      return;
    }
    const ctx = ensureAudio();
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;

    // Max-loudness crisp mechanical "tret" transient
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.032);

    gain.gain.setValueAtTime(1.0, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.038);

    // Upper snap click layer for sharp presence
    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = "square";
    snap.frequency.setValueAtTime(2600, now);
    snap.frequency.exponentialRampToValueAtTime(520, now + 0.015);

    snapGain.gain.setValueAtTime(0.55, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

    snap.connect(snapGain);
    snapGain.connect(ctx.destination);
    snap.start(now);
    snap.stop(now + 0.02);

    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(10);
      } catch {
        // ignore unsupported
      }
    }
  }, [ensureAudio]);

  useEffect(() => {
    const stage = stageRef.current;
    let rafId = 0;
    let prevTs = performance.now();
    let visible = true;
    const hiddenFlags = new Uint8Array(total).fill(2);
    const lastZ = new Int16Array(total).fill(-1);
    const lastPE = new Uint8Array(total).fill(2);

    const tickFrame = (ts: number) => {
      rafId = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.05, (ts - prevTs) / 1000);
      prevTs = ts;

      if (!draggingRef.current) {
        if (Math.abs(velRef.current) > 0.002) {
          posRef.current += velRef.current * dt;
          velRef.current *= Math.pow(0.04, dt);
        } else if (ts > autoPauseUntilRef.current) {
          posRef.current += 0.1 * dt;
        }
      }

      const currentPos = posRef.current;
      const roundedIdx = Math.round(currentPos);
      if (roundedIdx !== lastTickIdxRef.current) {
        lastTickIdxRef.current = roundedIdx;
        if (draggingRef.current || Math.abs(velRef.current) > 0.05) {
          playCardTick();
        }
      }

      for (let i = 0; i < total; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        let diff = (i - currentPos) % total;
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;

        const absDiff = Math.abs(diff);

        if (absDiff > 3.6) {
          if (hiddenFlags[i] !== 1) {
            hiddenFlags[i] = 1;
            el.style.opacity = "0";
            el.style.visibility = "hidden";
            el.style.pointerEvents = "none";
            el.style.willChange = "auto";
          }
          continue;
        }

        if (hiddenFlags[i] !== 0) {
          hiddenFlags[i] = 0;
          el.style.visibility = "visible";
          el.style.willChange = "transform, opacity";
        }

        const x = diff * CARD_SPACING;
        const y = Math.pow(absDiff, 1.5) * 14;
        const rotate = diff * 4.2;
        const scale = Math.max(0.78, 1.06 - absDiff * 0.085);
        const opacity = Math.max(0, 1 - Math.max(0, absDiff - 2.1) * 0.65);
        const zIndex = Math.round(50 - absDiff * 10);

        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg) scale(${scale})`;
        el.style.opacity = String(opacity);
        if (lastZ[i] !== zIndex) {
          lastZ[i] = zIndex;
          el.style.zIndex = String(zIndex);
        }
        const peFlag = opacity > 0.25 ? 1 : 0;
        if (lastPE[i] !== peFlag) {
          lastPE[i] = peFlag;
          el.style.pointerEvents = peFlag ? "auto" : "none";
        }
      }

      rafId = requestAnimationFrame(tickFrame);
    };

    const wake = () => {
      if (rafId || !visible || document.hidden) return;
      prevTs = performance.now();
      rafId = requestAnimationFrame(tickFrame);
    };

    const observer =
      stage && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting);
              if (visible) wake();
              else if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { rootMargin: "120px" }
          )
        : null;
    if (observer && stage) observer.observe(stage);

    const onVisibility = () => {
      if (!document.hidden && visible) wake();
      else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    rafId = requestAnimationFrame(tickFrame);
    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [total, playCardTick]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    ensureAudio();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    draggingRef.current = true;
    downPosRef.current = { x: e.clientX, y: e.clientY };
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velRef.current = 0;
    autoPauseUntilRef.current = performance.now() + 3500;
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const now = performance.now();
    const dx = e.clientX - lastXRef.current;
    const dt = Math.max(0.004, (now - lastTimeRef.current) / 1000);

    const deltaCards = -dx / CARD_SPACING;
    posRef.current += deltaCards;
    velRef.current = velRef.current * 0.4 + (deltaCards / dt) * 0.6;

    lastXRef.current = e.clientX;
    lastTimeRef.current = now;
  };

  const handleStagePointerUp = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (e) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    }
    draggingRef.current = false;
    autoPauseUntilRef.current = performance.now() + 2500;
  };

  const handleWheel = (e: React.WheelEvent) => {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
    if (delta !== 0) {
      posRef.current += delta / CARD_SPACING;
      autoPauseUntilRef.current = performance.now() + 2500;
    }
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onWheel={handleWheel}
      className="relative mx-auto flex h-[385px] w-full cursor-grab items-center justify-center overflow-hidden select-none touch-pan-y active:cursor-grabbing sm:h-[440px]"
      style={{
        maskImage:
          "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
      }}
    >
      {games.map((game, idx) => (
        <div
          key={game.id}
          ref={(node) => {
            cardRefs.current[idx] = node;
          }}
          role="button"
          tabIndex={0}
          aria-label={`Lihat detail ${game.title}`}
          onPointerUp={(e) => {
            const start = downPosRef.current;
            if (!start) return;
            const dist = Math.hypot(
              e.clientX - start.x,
              e.clientY - start.y
            );
            if (dist < 14) {
              openGameWithTransition(game, cardRefs.current[idx]);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openGameWithTransition(game, cardRefs.current[idx]);
            }
          }}
          className="absolute w-[188px] cursor-pointer opacity-0 sm:w-[216px]"
          style={{ contain: "layout style paint" }}
        >
          <GameCard game={game} priority={idx < 3 || idx >= total - 2} />
        </div>
      ))}
    </div>
  );
});
