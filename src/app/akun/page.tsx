"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthModal } from "@/components/auth/AuthModal";
import { Kosi } from "@/components/ui/Kosi";
import { KOSI_AVATARS } from "@/data/seed";
import { useVenue } from "@/lib/realtime/VenueProvider";

function AkunContent() {
  const searchParams = useSearchParams();
  const notice = searchParams.get("notice");
  const authError = searchParams.get("auth_error");

  const {
    currentUser,
    setCurrentUserProfile,
    logout,
    bookings,
    lobbies,
  } = useVenue();

  const [draftNick, setDraftNick] = useState<string | null>(null);
  const [draftPhone, setDraftPhone] = useState<string | null>(null);
  const [draftAvatar, setDraftAvatar] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);

  const nickname = draftNick ?? currentUser.nickname;
  const phone = draftPhone ?? (currentUser.phone ?? "");
  const avatar = draftAvatar ?? currentUser.avatar;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await setCurrentUserProfile(nickname, avatar, phone);
    setDraftNick(null);
    setDraftPhone(null);
    setDraftAvatar(null);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const myBookings = bookings.filter((b) => Boolean(b.code));
  const isStaffLoggedIn = currentUser.provider === "email" && !currentUser.isGuest;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl">
            Akun & Profil Kosi
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
            {isStaffLoggedIn
              ? `Masuk sebagai ${currentUser.email ?? currentUser.nickname}${
                  currentUser.role === "admin" ? " · Admin" : ""
                }`
              : "Atur nama panggilan, nomor WhatsApp, dan avatar Kosi untuk booking cepat & lobi."}
          </p>
        </div>

        <div className="flex gap-2">
          {!isStaffLoggedIn ? (
            <button
              type="button"
              onClick={() => setShowStaffModal(true)}
              className="sticker-btn rounded-2xl px-4 py-2 text-xs font-bold"
              style={{ backgroundColor: "var(--paper)" }}
            >
              Masuk Staf / Admin
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void logout()}
              className="sticker-btn rounded-2xl px-4 py-2 text-xs font-bold"
              style={{ backgroundColor: "var(--paper)" }}
            >
              Keluar Akun Staf
            </button>
          )}
        </div>
      </div>

      {(notice || authError) && (
        <div
          className="sticker-box rounded-2xl p-4 text-xs font-semibold"
          style={{ borderColor: "var(--tomat)" }}
        >
          {notice === "admin-login" &&
            "Silakan masuk dengan akun staf/admin untuk mengakses Panel Admin."}
          {notice === "admin-role" &&
            "Akun ini belum memiliki role admin. Ubah kolom profiles.role menjadi 'admin' di Supabase Dashboard untuk membuka Panel Admin."}
          {authError === "callback" &&
            "Gagal memverifikasi tautan masuk. Silakan coba kembali."}
        </div>
      )}

      <form onSubmit={handleSave} className="sticker-box space-y-4 rounded-3xl p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="akun-nick" className="text-xs font-bold">
              Nama Panggilan
            </label>
            <input
              id="akun-nick"
              type="text"
              maxLength={32}
              value={nickname}
              onChange={(e) => setDraftNick(e.target.value)}
              className="mt-1.5 w-full rounded-xl border-2 px-3.5 py-2.5 text-sm font-semibold outline-none"
              style={{
                backgroundColor: "var(--paper)",
                borderColor: "var(--border-ink)",
              }}
            />
          </div>

          <div>
            <label htmlFor="akun-wa" className="text-xs font-bold">
              Nomor WhatsApp
            </label>
            <input
              id="akun-wa"
              type="tel"
              inputMode="tel"
              maxLength={20}
              placeholder="081234567890"
              value={phone}
              onChange={(e) => setDraftPhone(e.target.value)}
              className="mt-1.5 w-full rounded-xl border-2 px-3.5 py-2.5 font-mono text-sm font-semibold outline-none"
              style={{
                backgroundColor: "var(--paper)",
                borderColor: "var(--border-ink)",
              }}
            />
          </div>
        </div>

        <div>
          <span className="text-xs font-bold">Avatar Kosi (8 Pilihan)</span>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {KOSI_AVATARS.map((av) => {
              const active = avatar === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setDraftAvatar(av.id)}
                  className="sticker-btn flex items-center gap-2 rounded-2xl p-2 text-xs font-bold"
                  style={{
                    backgroundColor: active
                      ? "var(--kuning)"
                      : "var(--paper)",
                    color: active ? "#1D1A2F" : "var(--ink)",
                  }}
                >
                  <Kosi size={32} bg={av.bg} eyeColor={av.eye} />
                  <span>{av.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="sticker-btn rounded-2xl px-6 py-3 text-sm font-bold text-white"
          style={{ backgroundColor: "var(--tomat)" }}
        >
          {saved ? "Tersimpan ✓" : "Simpan Profil"}
        </button>
      </form>

      {/* Bookings & Lobbies */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sticker-box rounded-3xl p-5">
          <h2 className="font-display text-xl">
            Tiket Booking ({myBookings.length})
          </h2>
          <div className="mt-3 space-y-2">
            {myBookings.map((b) => (
              <Link
                key={b.id}
                href={`/booking/${b.code}`}
                className="flex items-center justify-between rounded-xl border-2 px-3 py-2 text-xs font-bold"
                style={{ borderColor: "var(--border-ink)" }}
              >
                <span className="font-mono-num">{b.code}</span>
                <span>Buka Tiket →</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="sticker-box rounded-3xl p-5">
          <h2 className="font-display text-xl">Lobi Aktif ({lobbies.length})</h2>
          <div className="mt-3 space-y-2">
            {lobbies.map((l) => (
              <Link
                key={l.id}
                href={`/lobi/${l.code}`}
                className="flex items-center justify-between rounded-xl border-2 px-3 py-2 text-xs font-bold"
                style={{ borderColor: "var(--border-ink)" }}
              >
                <span className="font-mono-num">{l.code}</span>
                <span>{l.members.length} pemain →</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <AuthModal
        open={showStaffModal}
        initialMode="staff"
        onClose={() => setShowStaffModal(false)}
        onSuccess={() => setShowStaffModal(false)}
      />
    </div>
  );
}

export default function AkunPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Memuat akun...</div>}>
      <AkunContent />
    </Suspense>
  );
}
