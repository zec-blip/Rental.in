"use client";

import Link from "next/link";
import { useState } from "react";
import { KOSI_AVATARS } from "@/data/seed";
import { Kosi } from "@/components/ui/Kosi";
import { useVenue } from "@/lib/realtime/VenueProvider";

export default function AkunPage() {
  const { currentUser, setCurrentUserProfile, bookings, lobbies } = useVenue();
  const [nickname, setNickname] = useState(currentUser.nickname);
  const [avatar, setAvatar] = useState(currentUser.avatar);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentUserProfile(nickname, avatar);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">Akun & Profil Kosi</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          Masuk sebagai tamu aktif — ubah nama panggilan dan avatar Kosi untuk
          tampil di lobi.
        </p>
      </div>

      <form onSubmit={handleSave} className="sticker-box space-y-4 rounded-3xl p-5">
        <div>
          <label htmlFor="akun-nick" className="text-xs font-bold">
            Nama Panggilan
          </label>
          <input
            id="akun-nick"
            type="text"
            maxLength={16}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="mt-1.5 w-full rounded-xl border-2 px-3.5 py-2.5 text-sm font-semibold outline-none"
            style={{
              backgroundColor: "var(--paper)",
              borderColor: "var(--border-ink)",
            }}
          />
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
                  onClick={() => setAvatar(av.id)}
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
          <h2 className="font-display text-xl">Tiket Booking ({bookings.length})</h2>
          <div className="mt-3 space-y-2">
            {bookings.map((b) => (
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
    </div>
  );
}
