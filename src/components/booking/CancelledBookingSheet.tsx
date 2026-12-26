"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { formatRupiah } from "@/lib/domain/codes";
import { formatDateLongWib, formatDateTimeWib, formatTimeWib } from "@/lib/domain/dateFormat";

export interface CancelledBookingSheetProps {
  bookingCode: string;
  stationName: string;
  startDate: Date;
  endDate: Date;
  packageName?: string | null;
  paymentMethodName: string;
  totalPrice: number;
  isPaid: boolean;
  refundStatus?: string | null;
  cancelledAtIso?: string | null;
  cancelReason?: string | null;
  adminWhatsapp?: string | null;
}

export function CancelledBookingSheet({
  bookingCode,
  stationName,
  startDate,
  endDate,
  packageName,
  paymentMethodName,
  totalPrice,
  isPaid,
  refundStatus,
  cancelledAtIso,
  cancelReason,
  adminWhatsapp,
}: CancelledBookingSheetProps) {
  const isRefunded = refundStatus === "refunded";
  const cancelledLabel = cancelledAtIso
    ? `Dibatalkan ${formatDateTimeWib(cancelledAtIso)}`
    : "Dibatalkan";

  const cleanWa = String(adminWhatsapp ?? "").replace(/\D/g, "");
  const waHref = cleanWa
    ? `https://wa.me/${cleanWa.startsWith("0") ? `62${cleanWa.slice(1)}` : cleanWa}?text=${encodeURIComponent(
        `Halo, saya mau tanya booking ${bookingCode} yang dibatalkan.`
      )}`
    : null;

  const reasonText =
    cancelReason && cancelReason.trim()
      ? cancelReason.trim()
      : "Alasan belum dicatat, hubungi admin";

  const summaryRows = [
    { label: "Meja", value: stationName },
    { label: "Tanggal", value: formatDateLongWib(startDate) },
    { label: "Jam", value: `${formatTimeWib(startDate)}–${formatTimeWib(endDate)} WIB` },
    { label: "Paket", value: packageName ? `Paket ${packageName}` : "—" },
    { label: "Kode booking", value: bookingCode, mono: true },
    { label: "Metode bayar", value: paymentMethodName },
  ];

  // Refund progress step index: 0 = Dibatalkan, 1 = Diproses kasir, 2 = Dana dikembalikan
  const activeStep = isRefunded ? 2 : 1;
  const steps = ["Dibatalkan", "Diproses kasir", "Dana dikembalikan"];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[560px] px-4 py-10 sm:py-14"
    >
      {/* Single clean #121722 surface — ZERO border, ZERO nested cards */}
      <div className="space-y-8 rounded-[24px] bg-[#121722] p-6 sm:p-9">
        {/* 1. Header: small red X + title + timestamp */}
        <header className="space-y-1.5">
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F87171]/15 text-sm font-black text-[#F87171]"
          >
            ✕
          </span>
          <h1 className="pt-1 font-display text-2xl font-extrabold tracking-tight text-[#F87171] sm:text-[28px]">
            Booking dibatalkan
          </h1>
          <p className="font-mono text-xs text-[#8B93A3]">{cancelledLabel}</p>
        </header>

        {/* 2. Alasan (replaces QR area) */}
        <section className="space-y-1.5 border-t border-[#232A38] pt-6">
          <p className="text-xs font-semibold text-[#8B93A3]">Alasan</p>
          <p className="text-lg font-bold leading-snug text-white sm:text-xl">
            {reasonText}
          </p>
        </section>

        {/* 3. Pengembalian dana (only shown if customer already paid) */}
        {isPaid && (
          <section className="space-y-4 border-t border-[#232A38] pt-6">
            <div>
              <p className="text-xs font-semibold text-[#8B93A3]">
                {isRefunded ? "Dana telah dikembalikan" : "Menunggu pengembalian dana"}
              </p>
              <p className="mt-1 font-mono text-3xl font-extrabold tracking-tight text-white">
                {formatRupiah(totalPrice)}
              </p>
            </div>

            {/* 3-step horizontal progress line */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center">
                {steps.map((_, idx) => (
                  <div key={idx} className={`flex items-center ${idx < 2 ? "flex-1" : ""}`}>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        idx <= activeStep ? "bg-[#38BDF8]" : "bg-[#232A38]"
                      }`}
                    />
                    {idx < 2 && (
                      <span
                        className={`h-0.5 flex-1 ${
                          idx < activeStep ? "bg-[#38BDF8]" : "bg-[#232A38]"
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 text-[11px] font-semibold">
                {steps.map((lbl, idx) => (
                  <span
                    key={lbl}
                    className={`${
                      idx === 0
                        ? "text-left"
                        : idx === 1
                          ? "text-center"
                          : "text-right"
                    } ${idx <= activeStep ? "text-white" : "text-[#8B93A3]"}`}
                  >
                    {lbl}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 4. Plain summary rows separated by thin hairlines */}
        <section className="divide-y divide-[#232A38] border-t border-[#232A38] text-sm">
          {summaryRows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 py-3.5"
            >
              <span className="text-[#8B93A3]">{row.label}</span>
              <span
                className={`text-right font-semibold text-white ${
                  row.mono ? "font-mono tracking-wider text-[#38BDF8]" : ""
                }`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </section>

        {/* 5. Actions: WA button (only if admin number configured) + 2 text links */}
        <footer className="space-y-4 pt-2">
          {waHref && (
            <motion.a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
              className="flex h-12 w-full items-center justify-center rounded-full bg-[#CFE8FF] text-sm font-extrabold text-[#0B0F17]"
            >
              Chat admin via WhatsApp
            </motion.a>
          )}

          <div className="flex items-center justify-center gap-6 text-xs font-bold">
            <Link
              href="/denah"
              className="text-[#38BDF8] transition-opacity hover:opacity-80"
            >
              Booking jadwal lain
            </Link>
            <Link
              href="/akun"
              className="text-[#8B93A3] transition-colors hover:text-white"
            >
              Lihat riwayat
            </Link>
          </div>
        </footer>
      </div>
    </motion.div>
  );
}
