import { Skeleton } from "@/components/ui/Skeleton";

export default function DenahLoading() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6"
      aria-busy="true"
      aria-label="Memuat denah meja"
    >
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">Denah Meja Live</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          Ketuk meja atau TV untuk lihat game terpasang, jadwal terisi, atau
          kunci slot.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="sticker-box flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {["Semua", "Reguler", "VIP", "Board Game"].map((label) => (
            <span
              key={label}
              className="sticker-btn rounded-xl px-3 py-1.5 text-xs font-bold"
              style={{ backgroundColor: "var(--paper)", color: "var(--ink)" }}
            >
              {label}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-xs font-bold">Cari Game:</span>
          <Skeleton className="h-8 w-full rounded-xl sm:w-56" />
        </div>
      </div>

      {/* FloorMap Skeleton */}
      <div className="w-full px-1 py-3 sm:px-0 sm:py-2">
        <div className="mb-5 grid grid-cols-4 gap-2 sm:inline-flex">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-8 w-full rounded-xl sm:w-24" />
          ))}
        </div>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h3 className="font-display text-xl leading-tight sm:text-3xl">
              Pilih tempat dudukmu.
            </h3>
            <Skeleton className="mt-1.5 h-[1lh] w-64 rounded-md text-xs sm:text-sm" />
          </div>
          <Skeleton className="h-10 w-full rounded-2xl sm:w-64" />
        </div>

        <div className="mx-auto mt-7 max-w-xl space-y-8">
          <div>
            <div className="mb-3.5 flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>Reguler PS4</span>
              <span className="font-mono">Rp 8.000/jam</span>
            </div>
            <div className="space-y-3.5 sm:space-y-3">
              {[0, 1].map((row) => (
                <div key={row} className="flex items-center gap-2.5 sm:gap-3.5">
                  <span className="w-3 shrink-0 font-mono text-xs font-bold text-slate-400 sm:w-4">
                    {row === 0 ? "A" : "B"}
                  </span>
                  <div className="grid min-w-0 flex-1 grid-cols-5 gap-2 sm:gap-3">
                    {[0, 1, 2, 3, 4].map((col) => (
                      <Skeleton
                        key={col}
                        className="h-13 w-full rounded-t-[16px] rounded-b-lg sm:h-15"
                      />
                    ))}
                  </div>
                  <span className="w-3 shrink-0 text-right font-mono text-xs font-bold text-slate-400 sm:w-4">
                    {row === 0 ? "A" : "B"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-7">
            <div className="mb-4 flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>Area Board Game · Meja Besar</span>
              <span className="font-mono">Rp 15.000/meja/jam</span>
            </div>
            <div className="space-y-5 sm:space-y-4">
              {[0, 1].map((row) => (
                <div key={row} className="flex items-center gap-2.5 sm:gap-3.5">
                  <span className="w-3 shrink-0 font-mono text-xs font-bold text-slate-400 sm:w-4">
                    {row === 0 ? "C" : "D"}
                  </span>
                  <div className="grid min-w-0 flex-1 grid-cols-3 gap-2.5 sm:gap-3.5">
                    {[0, 1, 2].map((col) => (
                      <Skeleton
                        key={col}
                        className="h-14 w-full rounded-2xl sm:h-16"
                      />
                    ))}
                  </div>
                  <span className="w-3 shrink-0 text-right font-mono text-xs font-bold text-slate-400 sm:w-4">
                    {row === 0 ? "C" : "D"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
