import Link from "next/link";

export default function BookingNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
      <div className="sticker-box w-full space-y-4 rounded-3xl p-6">
        <h1 className="font-display text-2xl text-white">
          Kode Booking Tidak Ditemukan
        </h1>
        <p className="text-sm text-slate-400">
          Pastikan kode booking sudah benar atau periksa riwayat pesanan Anda.
        </p>
        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
          <Link
            href="/denah"
            className="rounded-full bg-[#CFE9FF] px-6 py-2.5 text-sm font-extrabold text-[#0B0F17]"
          >
            Kembali ke Denah
          </Link>
          <Link
            href="/akun"
            className="rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-bold text-white hover:bg-white/10"
          >
            Lihat Riwayat Akun
          </Link>
        </div>
      </div>
    </div>
  );
}
