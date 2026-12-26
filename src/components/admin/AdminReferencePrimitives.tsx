"use client";

import { useState } from "react";
import { formatRupiah } from "@/lib/domain/codes";

export type ZoneKey = "VIP Room" | "PS4" | "Meja Board";

const ZONE_PALETTE: Record<ZoneKey, { body: string; tab: string; accent: string }> = {
  "VIP Room": { body: "#2A2142", tab: "#3A2E5C", accent: "#C4B5FD" },
  PS4: { body: "#14283A", tab: "#1E3A55", accent: "#38BDF8" },
  "Meja Board": { body: "#33290F", tab: "#4A3B12", accent: "#FFD60A" },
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
  avatars,
  active,
  onClick,
}: {
  zone: ZoneKey;
  occupied: number;
  total: number;
  avatars: string[];
  active: boolean;
  onClick: () => void;
}) {
  const palette = ZONE_PALETTE[zone];
  const shown = avatars.slice(0, 3);
  const extra = Math.max(0, avatars.length - shown.length);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative h-[135px] w-[215px] shrink-0 cursor-pointer border-0 bg-transparent p-0 text-left outline-none ring-0 transition-transform duration-150 ${
        active ? "-translate-y-1" : "hover:-translate-y-0.5 active:translate-y-0"
      }`}
    >
      {/* Exact SVG curved-tab folder with back peeking layer (ZERO border/outline/ring) */}
      <svg
        viewBox="0 0 215 135"
        className="absolute inset-0 h-full w-full"
        fill="none"
        aria-hidden="true"
      >
        {/* Back layer peeking tab */}
        <path
          d="M16 4 C16 1.8 17.8 0 20 0 H74 C82 0 86 10 94 10 H197 C206 10 213 17 213 26 V119 C213 127.8 205.8 135 197 135 H18 C9.2 135 2 127.8 2 119 V18 C2 10.3 8.3 4 16 4 Z"
          fill={palette.tab}
        />
        {/* Main front folder body with smooth S-curve tab */}
        <path
          d="M2 24 C2 15.2 9.2 8 18 8 H72 C82 8 86 22 98 22 H197 C205.8 22 213 29.2 213 38 V117 C213 126.9 204.9 135 195 135 H20 C10.1 135 2 126.9 2 117 Z"
          fill={active ? palette.tab : palette.body}
        />
      </svg>

      {/* Content overlay */}
      <div className="relative z-10 flex h-full flex-col justify-between px-4 pt-8 pb-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="font-mono text-[13px] font-bold leading-snug text-white group-focus-visible:underline">
              {zone}
            </span>
            {active && (
              <span
                className="mt-1 block h-0.5 w-8 rounded-full"
                style={{ backgroundColor: palette.accent }}
              />
            )}
          </div>
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.08] text-xs font-bold text-slate-300"
          >
            ⋮
          </span>
        </div>

        <div>
          <div className="mb-2.5 h-px w-full bg-white/[0.09]" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center -space-x-2">
              {shown.length > 0 ? (
                shown.map((name, i) => (
                  <span
                    key={`${name}-${i}`}
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-[#0B0F17] bg-[#171E2C] font-mono text-[9px] font-bold text-white"
                  >
                    {getInitials(name)}
                  </span>
                ))
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-white/25 font-mono text-[9px] text-slate-400">
                  –
                </span>
              )}
              {extra > 0 && (
                <span className="pl-2.5 font-mono text-[10px] font-bold text-slate-300">
                  +{extra}
                </span>
              )}
            </div>
            <span className="font-mono text-[11px] font-semibold" style={{ color: palette.accent }}>
              {occupied}/{total} terpakai
            </span>
          </div>
        </div>
      </div>
    </button>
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
      className="group relative h-[155px] w-full max-w-[230px] cursor-pointer overflow-hidden rounded-[18px] border border-[#232A38] bg-[#121722] text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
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
  "Tamu membatalkan",
  "Salah pilih jadwal",
  "Tidak ada konfirmasi",
  "Kendala teknis di meja",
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
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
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
        className="w-full max-w-md space-y-4 rounded-[18px] border border-[#232A38] bg-[#121722] p-5 shadow-2xl"
      >
        <div>
          <h3 className="text-base font-extrabold text-white">Batalkan Booking</h3>
          <p className="mt-1 text-xs text-[#8B93A3]">
            {customerName} · <span className="font-mono text-[#38BDF8]">{bookingCode}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CANCEL_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setReason(preset)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                reason === preset
                  ? "border-[#F87171] bg-[#F87171]/15 text-[#F87171]"
                  : "border-[#232A38] bg-[#0B0F17] text-[#8B93A3] hover:text-white"
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="cancel-reason-input" className="mb-1.5 block text-xs font-bold text-slate-300">
            Alasan pembatalan (wajib)
          </label>
          <textarea
            id="cancel-reason-input"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Tulis alasan pembatalan..."
            className="w-full rounded-xl border border-[#232A38] bg-[#0B0F17] p-3 text-xs text-white placeholder:text-slate-600 outline-none focus:border-[#F87171]"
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
            disabled={!reason.trim() || busy}
            onClick={() => {
              onConfirm(reason.trim());
              setReason("");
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
