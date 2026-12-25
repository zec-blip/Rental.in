"use client";

import { useState, type FormEvent } from "react";
import { validateIndonesianWhatsApp } from "@/lib/domain/whatsapp";
import { useVenue } from "@/lib/realtime/VenueProvider";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (identity?: { nickname: string; phone: string }) => void;
  subtitle?: string;
  submitLabel?: string;
}

export function AuthModal({
  open,
  onClose,
  onSuccess,
  subtitle = "Cukup isi nama panggilan dan nomor WhatsApp aktif untuk mengunci meja dan menyimpan tiket.",
  submitLabel = "Simpan & Lanjut Booking",
}: AuthModalProps) {
  const { isDemoLocal, currentUser, loginAsGuest } = useVenue();

  const [nickname, setNickname] = useState(
    currentUser.nickname !== "Pemain Tamu" ? currentUser.nickname : ""
  );
  const [phone, setPhone] = useState(currentUser.phone ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const verifyWhatsAppNumber = async (rawPhone: string) => {
    const localCheck = validateIndonesianWhatsApp(rawPhone);
    if (!localCheck.valid) {
      setError(localCheck.error ?? "Nomor WhatsApp tidak valid.");
      return null;
    }
    try {
      const res = await fetch("/api/whatsapp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: rawPhone }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        verified?: boolean;
        display?: string;
        error?: string;
      } | null;
      if (!res.ok || !json?.ok || !json.verified) {
        setError(json?.error ?? "Nomor WhatsApp gagal diverifikasi.");
        return null;
      }
      const nextDisplay = json.display ?? localCheck.display;
      setPhone(nextDisplay);
      return nextDisplay;
    } catch {
      setError("Gagal menghubungi layanan verifikasi WhatsApp.");
      return null;
    }
  };

  const handleGuestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const verifiedPhone = await verifyWhatsAppNumber(phone);
      if (!verifiedPhone) return;

      const res = await loginAsGuest({ nickname, phone: verifiedPhone });
      if (!res.ok) {
        setError(res.error ?? "Periksa kembali nama dan nomor WhatsApp.");
        return;
      }
      onSuccess?.({ nickname: nickname.trim(), phone: verifiedPhone });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="sticker-box w-full max-w-md rounded-3xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#38BDF8]">
              {isDemoLocal ? "Booking Cepat · Demo" : "Booking Cepat"}
            </span>
            <h3 className="font-display mt-2 text-2xl">Atas Nama Siapa?</h3>
            <p
              className="mt-1 text-xs leading-relaxed"
              style={{ color: "var(--ink-muted)" }}
            >
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold transition-colors hover:bg-white/10"
            style={{
              backgroundColor: "var(--paper)",
              borderColor: "var(--border-ink)",
            }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleGuestSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="text-xs font-bold">Nama Panggilan / Lengkap</label>
            <input
              type="text"
              maxLength={32}
              required
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Contoh: Raka"
              className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[#38BDF8]"
              style={{
                backgroundColor: "var(--paper)",
                borderColor: "var(--border-ink)",
                color: "var(--ink)",
              }}
            />
          </div>

          <div>
            <label className="text-xs font-bold">Nomor WhatsApp Aktif</label>
            <input
              type="tel"
              inputMode="tel"
              maxLength={20}
              required
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setError(null);
              }}
              placeholder="Contoh: 081234567890"
              className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm font-mono outline-none focus:border-[#38BDF8]"
              style={{
                backgroundColor: "var(--paper)",
                borderColor: "var(--border-ink)",
                color: "var(--ink)",
              }}
            />
          </div>

          {error && (
            <p
              className="rounded-xl p-2.5 text-xs font-bold"
              style={{ backgroundColor: "var(--tomat)", color: "#fff" }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="sticker-btn mt-1 w-full rounded-2xl py-3 text-sm font-bold text-[#0B0C10] disabled:opacity-60"
            style={{ backgroundColor: "#38BDF8" }}
          >
            {submitting ? "Memverifikasi & Menyimpan..." : submitLabel}
          </button>
        </form>
      </div>
    </div>
  );
}
