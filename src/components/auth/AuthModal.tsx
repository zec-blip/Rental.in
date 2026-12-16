"use client";

import { useState, type FormEvent } from "react";
import { useVenue } from "@/lib/realtime/VenueProvider";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (identity?: { nickname: string; phone: string }) => void;
  subtitle?: string;
  initialMode?: "guest" | "staff";
  submitLabel?: string;
}

export function AuthModal({
  open,
  onClose,
  onSuccess,
  subtitle = "Cukup isi nama panggilan dan nomor WhatsApp aktif untuk mengunci meja dan menyimpan tiket.",
  initialMode = "guest",
  submitLabel = "Simpan & Lanjut Booking →",
}: AuthModalProps) {
  const { isDemoLocal, currentUser, loginAsGuest, loginWithEmail } = useVenue();
  const [mode, setMode] = useState<"guest" | "staff">(initialMode);

  // Guest booking fields (ala necutbarber.shop — tanpa password & tanpa Google)
  const [nickname, setNickname] = useState(
    currentUser.nickname !== "Pemain Tamu" ? currentUser.nickname : ""
  );
  const [phone, setPhone] = useState(currentUser.phone ?? "");

  // Staff/Admin login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleGuestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await loginAsGuest({ nickname, phone });
      if (!res.ok) {
        setError(res.error ?? "Periksa kembali nama dan nomor WhatsApp.");
        return;
      }
      onSuccess?.({ nickname: nickname.trim(), phone: phone.trim() });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStaffSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Masukkan alamat email staf/admin yang valid.");
      return;
    }
    if (password.trim().length < (isDemoLocal ? 4 : 6)) {
      setError(`Kata sandi minimal ${isDemoLocal ? 4 : 6} karakter.`);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await loginWithEmail({
        mode: "login",
        email: cleanEmail,
        password: password.trim(),
      });
      if (!res.ok) {
        setError(res.error ?? "Email atau kata sandi salah.");
        return;
      }
      onSuccess?.({ nickname: nickname.trim(), phone: phone.trim() });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="sticker-box w-full max-w-md rounded-3xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#38BDF8]">
              {mode === "staff"
                ? "Portal Staf & Admin"
                : isDemoLocal
                  ? "Booking Cepat · Demo"
                  : "Booking Cepat"}
            </span>
            <h3 className="font-display mt-2 text-2xl">
              {mode === "staff" ? "Masuk Staf / Admin" : "Atas Nama Siapa?"}
            </h3>
            <p
              className="mt-1 text-xs leading-relaxed"
              style={{ color: "var(--ink-muted)" }}
            >
              {mode === "staff"
                ? "Khusus pemilik dan kasir Rental.in untuk mengelola sesi meja."
                : subtitle}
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

        {mode === "guest" ? (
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
              <label className="text-xs font-bold">Nomor WhatsApp</label>
              <input
                type="tel"
                inputMode="tel"
                maxLength={20}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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
              {submitting ? "Menyimpan..." : submitLabel}
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setMode("staff");
                  setError(null);
                }}
                className="text-[11px] font-semibold underline opacity-65 transition-opacity hover:opacity-100"
                style={{ color: "var(--ink-muted)" }}
              >
                Masuk sebagai Staf / Admin
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleStaffSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="text-xs font-bold">Email Staf / Admin</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rentalin.id"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[#38BDF8]"
                style={{
                  backgroundColor: "var(--paper)",
                  borderColor: "var(--border-ink)",
                  color: "var(--ink)",
                }}
              />
            </div>

            <div>
              <label className="text-xs font-bold">Kata Sandi</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[#38BDF8]"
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
              {submitting ? "Memeriksa..." : "Masuk ke Panel Staf →"}
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setMode("guest");
                  setError(null);
                }}
                className="text-[11px] font-semibold underline opacity-65 transition-opacity hover:opacity-100"
                style={{ color: "var(--ink-muted)" }}
              >
                ← Kembali ke Booking Pelanggan
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
