import Link from "next/link";
import { Skeleton } from "@/components/ui/Skeleton";

export function BookingReceiptSkeleton() {
  return (
    <div
      className="mx-auto max-w-xl space-y-5 px-4 py-6 sm:px-6"
      aria-busy="true"
      aria-label="Memuat struk booking"
    >
      <div
        className="overflow-hidden rounded-3xl bg-gradient-to-b from-[#1A2234] via-[#111622] to-[#0B0E16] shadow-2xl backdrop-blur-md"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 45% at 80% 0%, rgba(56,189,248,0.12), transparent 65%), linear-gradient(to bottom, #1A2234 0%, #111622 45%, #0B0E16 100%)",
        }}
      >
        {/* Receipt Header */}
        <div className="px-6 pt-5 pb-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-400">
              ✓ Pembayaran Lunas
            </span>
            <Skeleton className="h-[1lh] w-28 rounded-md font-mono text-xs" />
          </div>
          <h1 className="font-display mt-3 text-2xl text-white">
            Struk Resmi Booking Rental.in
          </h1>
          <div className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-slate-400">
            <span>Order ID:</span>
            <Skeleton className="inline-block h-[1lh] w-36 rounded-md" />
          </div>
          <div className="mt-4 h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
        </div>

        {/* Receipt Details Table */}
        <div className="space-y-4 px-6 pt-1 pb-6 text-sm">
          <div className="grid grid-cols-2 gap-y-3 text-xs">
            <div>
              <p className="text-slate-400">Atas Nama</p>
              <Skeleton className="mt-0.5 h-[1lh] w-28 rounded-md" />
              <Skeleton className="mt-0.5 h-[1lh] w-24 rounded-md text-[11px]" />
            </div>
            <div className="flex flex-col items-end text-right">
              <p className="text-slate-400">Kode Booking</p>
              <Skeleton className="mt-0.5 h-[1lh] w-24 rounded-md font-mono text-lg" />
            </div>

            <div>
              <p className="text-slate-400">Ruang / Meja</p>
              <Skeleton className="mt-0.5 h-[1lh] w-24 rounded-md" />
              <Skeleton className="mt-0.5 h-[1lh] w-28 rounded-md text-[11px]" />
            </div>
            <div className="flex flex-col items-end text-right">
              <p className="text-slate-400">Jam & Durasi</p>
              <Skeleton className="mt-0.5 h-[1lh] w-28 rounded-md font-mono" />
              <Skeleton className="mt-0.5 h-[1lh] w-16 rounded-md text-[11px]" />
            </div>

            <div className="col-span-2">
              <p className="text-slate-400">Tanggal</p>
              <Skeleton className="mt-0.5 h-[1lh] w-44 rounded-md" />
            </div>
          </div>

          {/* Metode Pembayaran */}
          <div className="h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-slate-400">Metode Pembayaran</span>
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-12 rounded" />
              <Skeleton className="h-[1lh] w-20 rounded-md" />
            </div>
          </div>

          {/* Rincian Biaya */}
          <div className="h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
          <div className="space-y-1.5 pt-1 text-xs">
            <div className="flex justify-between text-slate-400">
              <Skeleton className="h-[1lh] w-36 rounded-md" />
              <Skeleton className="h-[1lh] w-20 rounded-md font-mono" />
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Biaya Layanan</span>
              <span className="font-mono text-slate-200">Rp 0</span>
            </div>
            <div className="flex justify-between pt-1.5 text-sm font-extrabold text-white">
              <span>Total Dibayar</span>
              <Skeleton className="h-[1lh] w-24 rounded-md font-mono" />
            </div>
          </div>

          {/* QR Check-in */}
          <div className="h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
          <div className="flex items-center justify-between gap-4 pt-1">
            <div className="space-y-1 text-xs">
              <p className="font-bold text-white">Siap Check-in di Kasir</p>
              <p className="leading-relaxed text-slate-400">
                Tunjukkan kode booking atau QR ini kepada petugas saat tiba di
                lokasi.
              </p>
            </div>
            <Skeleton className="h-[104px] w-[104px] shrink-0 rounded-xl" />
          </div>

          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <Link
              href="/denah"
              className="flex-1 rounded-full bg-[#CFE9FF] py-3 text-center text-sm font-extrabold text-[#0B0F17]"
            >
              Kembali ke Denah
            </Link>
            <Link
              href="/akun"
              className="flex-1 rounded-full border border-white/15 bg-white/5 py-3 text-center text-sm font-bold text-white hover:bg-white/10"
            >
              Lihat Riwayat Akun
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
