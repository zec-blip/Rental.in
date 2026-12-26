"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { formatRupiah } from "@/lib/domain/codes";
import { adminSpring, jelly } from "@/lib/admin/motion";

export type ZoneKey = "VIP Room" | "PS4" | "Meja Board";

const ZONE_PALETTE: Record<
  ZoneKey,
  { body: string; tab: string; accent: string; image: string; imgClass: string }
> = {
  "VIP Room": {
    body: "#2A2142",
    tab: "#3A2E5C",
    accent: "#C4B5FD",
    image: "/admin/zones/ps5.webp",
    imgClass: "h-[96px] w-auto",
  },
  PS4: {
    body: "#14283A",
    tab: "#1E3A55",
    accent: "#38BDF8",
    image: "/admin/zones/ps4.webp",
    imgClass: "h-[60px] w-auto",
  },
  "Meja Board": {
    body: "#33290F",
    tab: "#4A3B12",
    accent: "#FFD60A",
    image: "/admin/zones/board.webp",
    imgClass: "h-[64px] w-auto",
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ZoneFolderCard({
  zone,
  occupied,
  total,
  active,
  compact = false,
  onClick,
}: {
  zone: ZoneKey;
  occupied: number;
  total: number;
  avatars?: string[];
  active: boolean;
  compact?: boolean;
  onClick: () => void;
}) {
  const palette = ZONE_PALETTE[zone];
  const [pulseId, setPulseId] = useState(0);
  const ratio = total > 0 ? Math.min(100, Math.round((occupied / total) * 100)) : 0;

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      transition={adminSpring.press}
      onClick={() => {
        setPulseId((n) => n + 1);
        onClick();
      }}
      className={`group relative shrink-0 cursor-pointer border-0 bg-transparent p-0 text-left outline-none ring-0 focus:outline-none focus-visible:outline-none ${
        compact ? "h-[126px] w-[176px]" : "h-[144px] w-[230px]"
      }`}
    >
      {/* Layer 1: SVG Back Folder Tab (behind peeking image) */}
      <svg
        viewBox="0 0 215 135"
        className="pointer-events-none absolute inset-0 h-full w-full"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M16 4 C16 1.8 17.8 0 20 0 H74 C82 0 86 10 94 10 H197 C206 10 213 17 213 26 V119 C213 127.8 205.8 135 197 135 H18 C9.2 135 2 127.8 2 119 V18 C2 10.3 8.3 4 16 4 Z"
          fill={palette.tab}
        />
      </svg>

      {/* Layer 2: Cutout hardware photo peeking out from behind front flap, tilted 8deg */}
      <motion.div
        key={pulseId}
        initial={
          pulseId > 0
            ? { y: active ? -16 : -14, rotate: active ? -8 : -6, scaleX: 1, scaleY: 1 }
            : false
        }
        animate={
          pulseId > 0
            ? {
                y: active ? -12 : 0,
                rotate: active ? -4 : 8,
                scaleX: jelly.scaleX,
                scaleY: jelly.scaleY,
              }
            : {
                y: active ? -12 : 0,
                rotate: active ? -4 : 8,
                scaleX: 1,
                scaleY: 1,
              }
        }
        transition={{
          y: adminSpring.pop,
          rotate: adminSpring.pop,
          scaleX: { duration: 0.5 },
          scaleY: { duration: 0.5 },
        }}
        className={`pointer-events-none absolute z-[5] origin-bottom ${
          compact
            ? zone === "VIP Room"
              ? "top-[-10px] right-[12px]"
              : "top-[-2px] right-[10px]"
            : zone === "VIP Room"
              ? "top-[-16px] right-[16px]"
              : "top-[-4px] right-[14px]"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={palette.image}
          alt={zone}
          loading="lazy"
          className={`${compact ? "scale-[0.82]" : ""} ${palette.imgClass} select-none object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.52)]`}
        />
      </motion.div>

      {/* Layer 3: SVG Front Folder Flap (smooth S-curve, covers bottom of peeking image) */}
      <svg
        viewBox="0 0 215 135"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2 24 C2 15.2 9.2 8 18 8 H72 C82 8 86 22 98 22 H197 C205.8 22 213 29.2 213 38 V117 C213 126.9 204.9 135 195 135 H20 C10.1 135 2 126.9 2 117 Z"
          fill={active ? palette.tab : palette.body}
        />
      </svg>

      {/* Layer 4: Content overlay (left/bottom so image never covers text) */}
      <div
        className={`relative z-20 flex h-full flex-col justify-end ${
          compact ? "px-3.5 pb-3.5" : "px-4 pb-4"
        }`}
      >
        <div className="max-w-[68%]">
          <span
            className={`block truncate font-mono font-bold leading-tight text-white group-focus-visible:underline ${
              compact ? "text-[13px]" : "text-[15px]"
            }`}
          >
            {zone}
          </span>
          <span
            className={`mt-1 block font-mono font-semibold ${
              compact ? "text-[11px]" : "text-[12px]"
            }`}
            style={{ color: palette.accent }}
          >
            {occupied}/{total} terpakai
          </span>
        </div>

        {/* Thin progress line showing occupied tables */}
        <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-white/[0.12]">
          <div
            className="h-full origin-left rounded-full transition-transform duration-300"
            style={{
              backgroundColor: palette.accent,
              transform: `scaleX(${ratio / 100})`,
            }}
          />
        </div>
      </div>
    </motion.button>
  );
}

export function BookingNotchCard({
  timeLabel,
  statusLabel,
  statusColor,
  customerName,
  stationName,
  paymentMethod,
  isPaid,
  amountIdr,
  hasFood,
  coverSrc,
  onClick,
  onMenuClick,
}: {
  timeLabel: string;
  statusLabel: string;
  statusColor: "blue" | "yellow" | "green" | "red";
  customerName: string;
  stationName: string;
  paymentMethod?: string | null;
  isPaid: boolean;
  amountIdr: number;
  hasFood: boolean;
  coverSrc?: string;
  onClick: () => void;
  onMenuClick?: () => void;
}) {
  const colorMap = {
    blue: "#38BDF8",
    yellow: "#FFD60A",
    green: "#34D399",
    red: "#F87171",
  };
  const dotColor = colorMap[statusColor];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      className="group relative h-[155px] w-[230px] shrink-0 cursor-pointer overflow-hidden rounded-[18px] border border-[#232A38] bg-[#121722] text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
    >
      {/* Cover strip (75px) */}
      <div className="relative h-[75px] w-full overflow-hidden bg-[#14283A]">
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={stationName}
            className="h-full w-full object-cover opacity-85 transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#1E3A55] via-[#14283A] to-[#0B0F17]" />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F17]/55 to-transparent" />
      </div>

      {/* Lower notched panel overlapping cover via SVG path (high left, curved dip right for pill ⋮) */}
      <svg
        viewBox="0 0 208 104"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[104px] w-full"
        aria-hidden="true"
      >
        <path
          d="M0 16 C0 7 7 0 16 0 H126 C138 0 144 18 158 18 H194 C202 18 208 24 208 32 V104 H0 Z"
          fill="#121722"
        />
      </svg>

      {/* Pill ⋮ button nestled inside the curved notch */}
      <button
        type="button"
        aria-label={`Opsi booking ${customerName}`}
        onClick={(e) => {
          e.stopPropagation();
          if (onMenuClick) onMenuClick();
          else onClick();
        }}
        className="absolute top-[52px] right-2.5 z-20 flex h-6 w-8 cursor-pointer items-center justify-center rounded-full border border-[#232A38] bg-[#171E2C] text-[12px] font-bold text-slate-200 hover:bg-[#232A38]"
      >
        ⋮
      </button>

      {/* Card body inside lower notched panel */}
      <div className="relative z-10 -mt-[14px] flex h-[94px] flex-col justify-between px-3 pt-2.5 pb-2.5">
        <div>
          <p className="flex items-center gap-1.5 truncate text-[10px] font-semibold text-[#8B93A3]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />
            <span className="font-mono">{timeLabel}</span>
            <span>·</span>
            <span style={{ color: dotColor }}>{statusLabel}</span>
          </p>
          <p className="mt-0.5 truncate font-mono text-[13px] font-bold text-white">
            {customerName}
          </p>
          {!isPaid && amountIdr > 0 && (
            <p className="mt-0.5 truncate font-mono text-[9px] font-bold text-[#F87171]">
              BELUM BAYAR {formatRupiah(amountIdr)}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 h-px w-full bg-[#232A38]" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171E2C] font-mono text-[8px] font-bold text-white border border-white/10">
                {getInitials(customerName)}
              </span>
              <span className="truncate font-mono text-[10px] text-[#8B93A3]">
                {stationName}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1 text-[10px]">
              <span
                title={isPaid ? `Lunas (${paymentMethod ?? "kasir"})` : "Belum bayar"}
                className={`rounded px-1 py-0.5 font-mono text-[9px] font-bold ${
                  isPaid
                    ? "bg-[#34D399]/15 text-[#34D399]"
                    : "bg-[#F87171]/15 text-[#F87171]"
                }`}
              >
                {isPaid ? "Rp" : "!"}
              </span>
              {hasFood && (
                <span
                  title="Ada pesanan Tal.Food"
                  className="rounded bg-[#FFD60A]/15 px-1 py-0.5 font-mono text-[9px] font-bold text-[#FFD60A]"
                >
                  F
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const CANCEL_PRESETS = [
  "Meja atau konsol bermasalah",
  "Jadwal bentrok",
  "Tidak datang",
  "Belum dibayar",
  "Permintaan pelanggan",
  "Lainnya",
];

export function CancelReasonModal({
  open,
  bookingCode,
  customerName,
  busy,
  onClose,
  onConfirm,
}: {
  open: boolean;
  bookingCode: string;
  customerName: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (reason: string, internalNote?: string) => void;
}) {
  const [selectedPreset, setSelectedPreset] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [internalNote, setInternalNote] = useState("");
  if (!open) return null;

  const finalReason =
    selectedPreset === "Lainnya" ? customReason.trim() : selectedPreset.trim();

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[210] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-4 rounded-[18px] border border-[#232A38] bg-[#121722] p-5 shadow-2xl"
      >
        <div>
          <h3 className="text-base font-extrabold text-white">Batalkan Booking</h3>
          <p className="mt-1 text-xs text-[#8B93A3]">
            {customerName} · <span className="font-mono text-[#38BDF8]">{bookingCode}</span>
          </p>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-bold text-slate-300">Pilih alasan (wajib)</p>
          <div className="flex flex-wrap gap-1.5">
            {CANCEL_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSelectedPreset(preset)}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  selectedPreset === preset
                    ? "border-[#F87171] bg-[#F87171]/15 text-[#F87171]"
                    : "border-[#232A38] bg-[#0B0F17] text-[#8B93A3] hover:text-white"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {selectedPreset === "Lainnya" && (
          <div>
            <label htmlFor="cancel-reason-input" className="mb-1.5 block text-xs font-bold text-slate-300">
              Tulis alasan pembatalan (wajib)
            </label>
            <textarea
              id="cancel-reason-input"
              rows={2}
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Tulis alasan pembatalan yang akan dilihat pelanggan..."
              className="w-full rounded-xl border border-[#232A38] bg-[#0B0F17] p-3 text-xs text-white placeholder:text-slate-600 outline-none focus:border-[#F87171]"
            />
          </div>
        )}

        <div>
          <label htmlFor="cancel-internal-note" className="mb-1.5 block text-xs font-bold text-[#8B93A3]">
            Catatan internal (opsional · tidak dikirim ke pelanggan)
          </label>
          <textarea
            id="cancel-internal-note"
            rows={2}
            value={internalNote}
            onChange={(e) => setInternalNote(e.target.value)}
            placeholder="Misal: TV unit rusak, teknisi sudah dihubungi"
            className="w-full rounded-xl border border-[#232A38] bg-[#0B0F17] p-3 text-xs text-white placeholder:text-slate-600 outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-10 cursor-pointer rounded-full border border-[#232A38] px-5 text-xs font-bold text-slate-300 hover:bg-white/5"
          >
            Kembali
          </button>
          <button
            type="button"
            disabled={!finalReason || busy}
            onClick={() => {
              onConfirm(finalReason, internalNote.trim() || undefined);
              setSelectedPreset("");
              setCustomReason("");
              setInternalNote("");
            }}
            className="h-10 cursor-pointer rounded-full bg-[#F87171] px-5 text-xs font-extrabold text-[#0B0F17] disabled:opacity-40"
          >
            {busy ? "Membatalkan..." : "Konfirmasi Batal"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmPaymentModal({
  open,
  title,
  amountIdr,
  methodLabel,
  busy,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  amountIdr: number;
  methodLabel?: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[210] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm space-y-4 rounded-[18px] bg-[#121722] p-6 shadow-2xl"
      >
        <div>
          <h3 className="text-base font-extrabold text-white">Konfirmasi Pembayaran</h3>
          <p className="mt-1 text-xs text-[#8B93A3]">{title}</p>
        </div>

        <p className="text-sm font-semibold leading-relaxed text-white">
          Sudah terima uang{" "}
          <span className="font-mono font-extrabold text-[#FFD60A]">
            {formatRupiah(amountIdr)}
          </span>{" "}
          {methodLabel ? methodLabel.toLowerCase() : "tunai"}?
        </p>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 cursor-pointer rounded-full bg-white/10 px-5 text-xs font-bold text-slate-200 hover:bg-white/15"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="h-10 cursor-pointer rounded-full bg-[#34D399] px-5 text-xs font-extrabold text-[#0B0F17] disabled:opacity-50"
          >
            {busy ? "Menyimpan..." : "Ya, sudah dibayar"}
          </button>
        </div>
      </div>
    </div>
  );
}
