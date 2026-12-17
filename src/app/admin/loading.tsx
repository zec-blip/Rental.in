import { Skeleton } from "@/components/ui/Skeleton";

export default function AdminLoading() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6"
      aria-busy="true"
      aria-label="Memuat panel admin"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl">
            Panel Pemilik Rental
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
            Kontrol cepat tiap meja dari HP. Perubahan langsung sinkron ke denah
            publik.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-32 rounded-xl" />
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="h-40 w-full rounded-3xl" />
        ))}
      </div>
    </div>
  );
}
