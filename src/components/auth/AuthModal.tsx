"use client";

import { useState, type FormEvent } from "react";
import { useVenue } from "@/lib/realtime/VenueProvider";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  subtitle?: string;
}

function GoogleLogoSvg() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function AuthModal({
  open,
  onClose,
  onSuccess,
  subtitle = "Masuk atau daftar akun terlebih dahulu untuk mengunci meja dan menyimpan kode booking.",
}: AuthModalProps) {
  const { loginDemo } = useVenue();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    if (password.trim().length < 4) {
      setError("Kata sandi minimal 4 karakter.");
      return;
    }
    if (mode === "register" && nickname.trim().length < 2) {
      setError("Nama panggilan minimal 2 karakter.");
      return;
    }

    const derivedName =
      nickname.trim() ||
      cleanEmail.split("@")[0].replace(/[._-]+/g, " ").trim() ||
      "Pemain";

    loginDemo({
      nickname: derivedName,
      email: cleanEmail,
      provider: "email",
    });
    setError(null);
    onSuccess?.();
  };

  const handleGoogleLogin = () => {
    loginDemo({
      nickname: "Pemain Google",
      email: "pemain.demo@gmail.com",
      provider: "google",
    });
    setError(null);
    onSuccess?.();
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
              Demo Akun Booking
            </span>
            <h3 className="font-display mt-2 text-2xl">
              {mode === "login" ? "Masuk untuk Booking" : "Daftar Akun Baru"}
            </h3>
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
            aria-label="Tutup dialog login"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold transition-colors hover:bg-white/10"
            style={{
              backgroundColor: "var(--paper)",
              borderColor: "var(--border-ink)",
            }}
          >
            ✕
          </button>
        </div>

        {/* Tombol Google Resmi */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="mt-5 flex w-full items-center justify-center gap-3 rounded-2xl border bg-white px-4 py-3 text-sm font-bold text-[#1F2937] shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
          style={{ borderColor: "rgba(255,255,255,0.2)" }}
        >
          <GoogleLogoSvg />
          <span>Lanjutkan dengan Google</span>
        </button>

        <div className="my-4 flex items-center gap-3">
          <div
            className="h-px flex-1"
            style={{ backgroundColor: "var(--border-ink)" }}
          />
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--ink-muted)" }}
          >
            atau dengan email
          </span>
          <div
            className="h-px flex-1"
            style={{ backgroundColor: "var(--border-ink)" }}
          />
        </div>

        {/* Switch Masuk / Daftar */}
        <div
          className="grid grid-cols-2 gap-1 rounded-xl border p-1"
          style={{
            backgroundColor: "var(--paper)",
            borderColor: "var(--border-ink)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className="rounded-lg py-1.5 text-xs font-bold transition-colors"
            style={{
              backgroundColor:
                mode === "login" ? "var(--biru-tinta)" : "transparent",
              color: mode === "login" ? "#FFF4DC" : "var(--ink-muted)",
            }}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className="rounded-lg py-1.5 text-xs font-bold transition-colors"
            style={{
              backgroundColor:
                mode === "register" ? "var(--biru-tinta)" : "transparent",
              color: mode === "register" ? "#FFF4DC" : "var(--ink-muted)",
            }}
          >
            Daftar
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === "register" && (
            <div>
              <label className="text-xs font-bold">Nama Panggilan</label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Contoh: Raka"
                className="mt-1 w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-[#38BDF8]"
                style={{
                  backgroundColor: "var(--paper)",
                  borderColor: "var(--border-ink)",
                  color: "var(--ink)",
                }}
              />
            </div>
          )}

          <div>
            <label className="text-xs font-bold">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="mt-1 w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-[#38BDF8]"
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 4 karakter"
              className="mt-1 w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-[#38BDF8]"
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
            className="sticker-btn mt-1 w-full rounded-2xl py-3 text-sm font-bold text-[#0B0C10]"
            style={{ backgroundColor: "#38BDF8" }}
          >
            {mode === "login"
              ? "Masuk & Lanjut Booking →"
              : "Daftar & Lanjut Booking →"}
          </button>
        </form>
      </div>
    </div>
  );
}
