"use client";

import { useEffect, useState } from "react";
import { formatTimeWib } from "@/lib/domain/dateFormat";

export function RealBookingQr({
  bookingCode,
  isCheckedIn,
  checkedInAtIso,
}: {
  bookingCode: string;
  isCheckedIn: boolean;
  checkedInAtIso?: string | null;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isCash, setIsCash] = useState(false);
  const [loading, setLoading] = useState(!isCheckedIn);
  const [error, setError] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (isCheckedIn) return;

    let cancelled = false;
    fetch(`/api/bookings/qr?code=${encodeURIComponent(bookingCode)}`, { cache: "no-store" })
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (cancelled) return;
        if (!ok || !json.ok) {
          setError(json.error ?? "Gagal memuat QR tiket.");
          return;
        }
        if (json.checkedIn) {
          setQrDataUrl(null);
          return;
        }
        setError(null);
        setIsCash(Boolean(json.isCash));
        setQrDataUrl(json.qrDataUrl ?? null);
      })
      .catch(() => {
        if (!cancelled) setError("Gagal menghubungi server QR.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bookingCode, isCheckedIn]);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `rentalin-qr-${bookingCode}.png`;
    a.click();
  };

  if (isCheckedIn) {
    const timeLabel = checkedInAtIso ? formatTimeWib(new Date(checkedInAtIso)) : "";
    return (
      <div className="border-t border-white/10 pt-4 text-center">
        <p className="text-sm font-extrabold text-emerald-400">
          Sudah check-in{timeLabel ? `, jam ${timeLabel} WIB` : ""}
        </p>
        <p className="mt-1 font-mono text-xs text-slate-400">
          Kode booking: {bookingCode}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 pt-1 text-center">
      <div className="space-y-0.5">
        <p className="text-xs font-extrabold text-white">
          {isCash ? "QR Check-in (Bayar di kasir)" : "QR Check-in"}
        </p>
        <p className="text-[11px] text-slate-400">
          Ketuk QR untuk memperbesar saat ditunjukkan ke kasir.
        </p>
      </div>

      {loading ? (
        <div className="h-[240px] w-[240px] animate-pulse rounded-xl bg-white/10" />
      ) : error ? (
        <p className="text-xs font-semibold text-rose-400">{error}</p>
      ) : qrDataUrl ? (
        <>
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label="Perbesar QR check-in"
            className="cursor-zoom-in overflow-hidden rounded-xl bg-white p-0 shadow-lg transition-transform active:scale-[0.98]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`QR Check-in ${bookingCode}`}
              width={240}
              height={240}
              className="block h-[240px] w-[240px] [image-rendering:pixelated]"
            />
          </button>

          <p className="font-mono text-base font-extrabold tracking-[0.18em] text-[#38BDF8]">
            {bookingCode}
          </p>

          <button
            type="button"
            onClick={handleDownload}
            className="cursor-pointer rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-white/10"
          >
            Simpan QR
          </button>
        </>
      ) : (
        <p className="text-xs text-slate-400">QR akan muncul setelah pembayaran dikonfirmasi.</p>
      )}

      {/* Fullscreen Zoom Modal */}
      {zoomOpen && qrDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-[220] flex flex-col items-center justify-center gap-4 bg-black/95 p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col items-center gap-3 rounded-2xl bg-white p-5"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`QR Check-in ${bookingCode}`}
              className="block h-[min(78vw,340px)] w-[min(78vw,340px)] [image-rendering:pixelated]"
            />
            <p className="font-mono text-lg font-extrabold tracking-[0.2em] text-[#0B0F17]">
              {bookingCode}
            </p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleDownload();
              }}
              className="cursor-pointer rounded-full bg-[#FFD60A] px-6 py-2.5 text-xs font-extrabold text-[#0B0F17]"
            >
              Simpan QR
            </button>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="cursor-pointer rounded-full bg-white/15 px-6 py-2.5 text-xs font-bold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
