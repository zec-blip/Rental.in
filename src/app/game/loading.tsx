import { Skeleton } from "@/components/ui/Skeleton";

export default function GameCatalogLoading() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6"
      aria-busy="true"
      aria-label="Memuat katalog game"
    >
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">Katalog Game</h1>
        <Skeleton className="mt-1.5 h-[1lh] w-72 rounded-md text-sm" />
      </div>

      {/* Filter & Search */}
      <div className="sticker-box flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {["Semua", "PS5", "PS4", "Board Game"].map((label) => (
            <span
              key={label}
              className="sticker-btn rounded-xl px-3.5 py-1.5 text-xs font-bold"
              style={{ backgroundColor: "var(--paper)", color: "var(--ink)" }}
            >
              {label}
            </span>
          ))}
        </div>
        <Skeleton className="h-9 w-full rounded-xl sm:w-64" />
      </div>

      {/* Grid 9:16 GameCard */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, idx) => (
          <Skeleton key={idx} className="aspect-[9/16] w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
