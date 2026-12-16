"use client";

import { Skeleton } from "@/components/ui/Skeleton";

const FAN_OFFSETS = [-3, -2, -1, 0, 1, 2, 3];
const CARD_SPACING = 205;

export function HomeSkeleton() {
  return (
    <div
      className="space-y-14 bg-[var(--paper)]"
      aria-busy="true"
      aria-label="Memuat beranda"
    >
      {/* Hero Skeleton — exact geometry of HomePage Hero + GameCarousel */}
      <section className="relative -mt-16 overflow-hidden pt-24 pb-8 sm:pt-28 sm:pb-10">
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <div className="flex flex-col items-center justify-center gap-y-2.5">
              <Skeleton className="h-10 w-[260px] rounded-2xl sm:h-[52px] sm:w-[390px] lg:h-[62px] lg:w-[460px]" />
              <Skeleton
                className="h-[42px] w-[230px] rounded-xl sm:h-[52px] sm:w-[330px] lg:h-[62px] lg:w-[380px]"
                style={{ backgroundColor: "rgba(56, 189, 248, 0.16)" }}
              />
            </div>

            <div className="mx-auto mt-4 flex max-w-xl flex-col items-center gap-2">
              <Skeleton className="h-3.5 w-[94%] rounded-full" />
              <Skeleton className="h-3.5 w-[86%] rounded-full" />
              <Skeleton className="h-3.5 w-[52%] rounded-full sm:hidden" />
            </div>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Skeleton className="h-11 w-full rounded-full sm:w-[186px]" />
              <Skeleton className="h-11 w-full rounded-full sm:w-[164px]" />
            </div>
          </div>

          {/* Fanned Game Cards Skeleton — exact GameCarousel math */}
          <div className="mt-10 sm:mt-12">
            <div
              className="relative mx-auto flex h-[385px] w-full items-center justify-center overflow-hidden sm:h-[440px]"
              style={{
                maskImage:
                  "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
              }}
            >
              {FAN_OFFSETS.map((diff) => {
                const absDiff = Math.abs(diff);
                const x = diff * CARD_SPACING;
                const y = Math.pow(absDiff, 1.5) * 14;
                const rotate = diff * 4.2;
                const scale = Math.max(0.78, 1.06 - absDiff * 0.085);
                const opacity = Math.max(0, 1 - Math.max(0, absDiff - 2.1) * 0.65);
                const zIndex = Math.round(50 - absDiff * 10);

                return (
                  <div
                    key={diff}
                    className="absolute w-[188px] sm:w-[216px]"
                    style={{
                      transform: `translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg) scale(${scale})`,
                      opacity,
                      zIndex,
                    }}
                  >
                    <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl">
                      <div className="skeleton-shimmer h-full w-full" />
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5"
                        style={{
                          background:
                            "linear-gradient(to top, rgba(11,12,16,0.85) 0%, rgba(11,12,16,0.35) 60%, transparent 100%)",
                        }}
                      >
                        <div className="flex gap-1.5">
                          <Skeleton className="h-4 w-9 rounded-md" />
                          <Skeleton className="h-4 w-9 rounded-md" />
                        </div>
                        <Skeleton className="mt-2 h-4 w-3/4 rounded-md" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Tarif 3-Column Skeleton — exact HomePage grid */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between rounded-3xl p-6"
              style={{ backgroundColor: "rgba(255, 255, 255, 0.03)" }}
            >
              <div>
                <Skeleton className="h-5 w-52 rounded-lg" />
                <Skeleton className="mt-3 h-7 w-32 rounded-lg" />
                <div className="mt-3 space-y-2">
                  <Skeleton className="h-3.5 w-full rounded-full" />
                  <Skeleton className="h-3.5 w-4/5 rounded-full" />
                </div>
              </div>
              <Skeleton className="mt-5 h-10 w-full rounded-[14px]" />
            </div>
          ))}
        </div>
      </section>

      {/* Live Floor Map Skeleton — exact FloorMap layout (Lantai 1: 10 Reguler + 6 Board) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <Skeleton className="h-3 w-28 rounded-full" />
            <Skeleton className="mt-2 h-8 w-64 rounded-xl" />
          </div>
          <Skeleton className="h-3.5 w-40 rounded-full" />
        </div>

        <div
          className="rounded-3xl p-3 sm:p-5"
          style={{ backgroundColor: "rgba(255, 255, 255, 0.03)" }}
        >
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Skeleton className="h-8 w-32 rounded-full" />
            <Skeleton className="h-8 w-32 rounded-full" />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-7">
              <Skeleton className="h-3 w-28 rounded-full" />
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 rounded-xl sm:h-14" />
                ))}
              </div>
            </div>
            <div className="space-y-2 lg:col-span-5">
              <Skeleton className="h-3 w-28 rounded-full" />
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 rounded-xl sm:h-14" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
