"use client";

import Link from "next/link";

interface RouteErrorStateProps {
  title?: string;
  description?: string;
  onRetry: () => void;
  backHref?: string;
  backLabel?: string;
}

export function RouteErrorState({
  title = "Gagal memuat halaman",
  description = "Terjadi kendala saat mengambil data terbaru. Silakan coba lagi.",
  onRetry,
  backHref = "/",
  backLabel = "Kembali ke Beranda",
}: RouteErrorStateProps) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
      <div className="sticker-box w-full space-y-4 rounded-3xl p-6">
        <h1 className="font-display text-2xl text-white">{title}</h1>
        <p className="text-sm text-slate-400">{description}</p>
        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onRetry}
            className="rounded-full bg-[#CFE9FF] px-6 py-2.5 text-sm font-extrabold text-[#0B0F17]"
          >
            Coba lagi
          </button>
          <Link
            href={backHref}
            className="rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-bold text-white hover:bg-white/10"
          >
            {backLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
