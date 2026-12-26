"use client";

import { useCallback, useEffect, useState } from "react";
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
  const [needsVerify, setNeedsVerify] = useState(false);
  const [waInput, setWaInput] = useState("");
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  const fetchQr = useCallback(
    async (wa?: string) => {
      const qs = new URLSearchParams({ code: bookingCode });
      if (wa) qs.set("wa", wa);
      const res = await fetch(`/api/bookings/qr?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setNeedsVerify(Boolean(json.needsVerification));
        setError(json.error ?? "Gagal memuat QR tiket.");
        setQrDataUrl(null);
        return;
      }
      setNeedsVerify(false);
      setError(null);
      if (json.checkedIn) {
        setQrDataUrl(null);
        return;
      }
      setIsCash(Boolean(json.isCash));
      setQrDataUrl(json.qrDataUrl ?? null);
    },
    [bookingCode]
  );

  useEffect(() => {
    if (isCheckedIn) return;
    let cancelled = false;
    fetch(`/api/bookings/qr?code=${encodeURIComponent(bookingCode)}`, { cache: "no-store" })
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (cancelled) return;
        if (!ok || !json.ok) {
          setNeedsVerify(Boolean(json.needsVerification));
          setError(json.error ?? "Gagal memuat QR tiket.");
          setQrDataUrl(null);
          return;
        }
        setNeedsVerify(false);
        setError(null);
        if (json.checkedIn) {
          setQrDataUrl(null);
          return;
        }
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
  }, [isCheckedIn, bookingCode]);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (waInput.replace(/\D/g, "").length < 4) return;
    setVerifyBusy(true);
    try {
      await fetchQr(waInput.trim());
    } finally {
      setVerifyBusy(false);
    }
  };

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
      <div className="pt-2 text-center">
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
    <div className="flex flex-col items-center gap-3 text-center">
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
      ) : needsVerify ? (
        <form onSubmit={handleVerifySubmit} className="w-full space-y-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-left">
          <p className="text-xs font-semibold leading-relaxed text-amber-200">
            {error}
          </p>
          <input
            type="tel"
            inputMode="numeric"
            placeholder="4 digit terakhir WA (mis. 1234)"
            value={waInput}
            onChange={(e) => setWaInput(e.target.value)}
            className="h-10 w-full rounded-lg border border-white/15 bg-[#0B0F17] px-3 font-mono text-xs text-white outline-none focus:border-[#38BDF8]"
          />
          <button
            type="submit"
            disabled={verifyBusy || waInput.replace(/\D/g, "").length < 4}
            className="h-10 w-full cursor-pointer rounded-lg bg-[#38BDF8] text-xs font-extrabold text-[#0B0F17] disabled:opacity-50"
          >
            {verifyBusy ? "Memeriksa..." : "Tampilkan QR"}
          </button>
        </form>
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
