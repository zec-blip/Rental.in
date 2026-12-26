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
  cancelledAtIso,
  cancelReason,
  adminWhatsapp,
}: CancelledBookingSheetProps) {
  const cancelledLabel = cancelledAtIso
    ? `Dibatalkan ${formatDateTimeWib(cancelledAtIso)}`
    : "Dibatalkan";

  const cleanWa = String(adminWhatsapp ?? "62987654321").replace(/\D/g, "");
  const waFormatted = cleanWa
    ? cleanWa.startsWith("0")
      ? `62${cleanWa.slice(1)}`
      : cleanWa
    : "62987654321";
  const waHref = `https://wa.me/${waFormatted}?text=${encodeURIComponent(
    `Halo, saya mau tanya booking ${bookingCode} yang dibatalkan.`
  )}`;

  const reasonText =
    cancelReason && cancelReason.trim()
      ? cancelReason.trim()
      : "Alasan belum dicatat, hubungi admin";

  const summaryRows = [
    { label: "Kode booking", value: bookingCode, mono: true },
    { label: "Meja", value: stationName },
    { label: "Tanggal", value: formatDateLongWib(startDate) },
    { label: "Jam", value: `${formatTimeWib(startDate)}–${formatTimeWib(endDate)} WIB` },
    { label: "Paket", value: packageName ? `Paket ${packageName}` : "—" },
    { label: "Metode bayar", value: paymentMethodName },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-[560px] px-4 py-10 sm:py-14"
    >
      {/* Single card #121722, radius 24px, padding 32px (HP 20px), NO border, NO nested cards */}
      <div className="space-y-7 rounded-[24px] bg-[#121722] p-5 sm:p-8">
        {/* 1. X icon, title, timestamp */}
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

        {/* 2. Alasan pembatalan */}
        <section className="space-y-1.5 border-t border-[#232A38] pt-6">
          <p className="text-xs font-semibold text-[#8B93A3]">Alasan pembatalan</p>
          <p className="text-lg font-bold leading-snug text-white sm:text-xl">
            {reasonText}
          </p>
        </section>

        {/* 3. Total dibayar / Total tagihan (no progress bar) */}
        <section className="space-y-1 border-t border-[#232A38] pt-6">
          <p className="text-xs font-semibold text-[#8B93A3]">
            {isPaid ? "Total dibayar" : "Total tagihan"}
          </p>
          <p className="font-mono text-3xl font-extrabold tracking-tight text-white">
            {formatRupiah(totalPrice)}
          </p>
          <p className="pt-1 text-sm text-[#B6C0D2]">
            {isPaid
              ? "Untuk pengembalian dana, hubungi admin."
              : "Belum dibayar"}
          </p>
        </section>

        {/* 4. Rincian bergaris tipis */}
        <section className="divide-y divide-[#232A38] border-t border-[#232A38] text-sm">
          {summaryRows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 py-3.5"
            >
              <span className="text-[#8B93A3]">{row.label}</span>
              <span
                className={`text-right font-semibold ${
                  row.mono ? "font-mono tracking-wider text-[#38BDF8]" : "text-white"
                }`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </section>

        {/* 5. Buttons: Chat admin Rental.in, then Denah & Riwayat */}
        <footer className="space-y-4 pt-1">
          <motion.a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 500, damping: 22 }}
            className="flex h-12 w-full items-center justify-center rounded-full bg-[#CFE8FF] text-sm font-extrabold text-[#0B0F17]"
          >
            Chat admin Rental.in
          </motion.a>

          <div className="flex items-center justify-center gap-6 text-xs font-bold">
            <Link
              href="/denah"
              className="text-[#38BDF8] transition-opacity hover:opacity-80"
            >
              Denah
            </Link>
            <Link
              href="/akun"
              className="text-[#8B93A3] transition-colors hover:text-white"
            >
              Riwayat
            </Link>
          </div>
        </footer>
      </div>
    </motion.div>
  );
}
