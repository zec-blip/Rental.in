import { Skeleton } from "@/components/ui/Skeleton";

export default function AkunLoading() {
  return (
    <div
      className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6"
      aria-busy="true"
      aria-label="Memuat riwayat pesanan"
    >
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">Pesanan Anda</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          Riwayat pesanan Anda tersimpan di halaman ini.
        </p>
      </div>

      {/* Cari Tiket Manual */}
      <div className="sticker-box flex flex-col gap-3 rounded-3xl p-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <span className="text-xs font-bold">
            Cari Kode Booking (jika buka dari HP lain)
          </span>
          <Skeleton className="mt-1.5 h-10 w-full rounded-xl" />
        </div>
        <Skeleton className="h-10 w-full rounded-xl sm:w-28" />
      </div>

      {/* Daftar Pesanan */}
      <div className="sticker-box space-y-3 rounded-3xl p-5">
        <h2 className="font-display text-xl">Riwayat Pemesanan</h2>
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
