"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import AkunLoading from "./loading";
import { useVenue } from "@/lib/realtime/VenueProvider";

function formatTimeRange(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  const fmt = (d: Date) =>
    d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  const dateStr = s.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
  return `${dateStr} · ${fmt(s)}–${fmt(e)} WIB`;
}

function PesananContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const notice = searchParams.get("notice");
  const authError = searchParams.get("auth_error");

  const {
    currentUser,
    setCurrentUserProfile,
    bookings,
    stations,
  } = useVenue();

  const [draftNick, setDraftNick] = useState<string | null>(null);
  const [draftPhone, setDraftPhone] = useState<string | null>(null);
  const [lookupCode, setLookupCode] = useState("");
  const [saved, setSaved] = useState(false);

  const nickname =
    draftNick ??
    (currentUser.nickname === "Pemain Tamu" ? "" : currentUser.nickname);
  const phone = draftPhone ?? (currentUser.phone ?? "");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await setCurrentUserProfile(
      nickname.trim() || "Pemain Tamu",
      currentUser.avatar,
      phone.trim()
    );
    setDraftNick(null);
    setDraftPhone(null);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lookupCode.trim().toUpperCase();
    if (clean.length >= 4) {
      router.push(`/booking/${clean}`);
    }
  };

  const myBookings = bookings.filter((b) => Boolean(b.code));

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">Pesanan Anda</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          Riwayat pesanan Anda tersimpan di halaman ini.
        </p>
      </div>

      {(notice || authError) && (
        <div
          className="sticker-box rounded-2xl p-4 text-xs font-semibold"
          style={{ borderColor: "var(--tomat)" }}
        >
          {notice === "admin-login" &&
            "Silakan masuk dengan akun staf/admin untuk mengakses Panel Admin."}
          {notice === "admin-role" &&
            "Akun ini belum memiliki role admin. Ubah kolom profiles.role menjadi 'admin' di Supabase Dashboard."}
          {authError === "callback" &&
            "Gagal memverifikasi tautan masuk. Silakan coba kembali."}
        </div>
      )}

      {/* Cari Tiket Manual */}
      <form
        onSubmit={handleLookup}
        className="sticker-box flex flex-col gap-3 rounded-3xl p-5 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label htmlFor="cari-kode" className="text-xs font-bold">
            Cari Kode Booking (jika buka dari HP lain)
          </label>
          <input
            id="cari-kode"
            type="text"
            maxLength={10}
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
            placeholder="Contoh: R9K4M7X2Q8"
            className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm font-bold uppercase tracking-wider outline-none focus:border-[#38BDF8]"
            style={{
              backgroundColor: "var(--paper)",
              borderColor: "var(--border-ink)",
            }}
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#CFE9FF] px-5 py-2.5 text-sm font-extrabold text-[#0B0F17] transition-opacity hover:opacity-90"
        >
          Buka Tiket
        </button>
      </form>

      {/* Daftar Pesanan Tersimpan */}
      <div className="sticker-box rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">
            Riwayat Pesanan ({myBookings.length})
          </h2>
          <Link
            href="/denah"
            className="text-xs font-bold text-[#38BDF8] hover:underline"
          >
            + Booking Meja
          </Link>
        </div>

        {myBookings.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
              Belum ada pesanan tersimpan di perangkat ini.
            </p>
            <Link
              href="/denah"
              className="mt-3 inline-block rounded-full bg-[#CFE9FF] px-5 py-2 text-xs font-extrabold text-[#0B0F17]"
            >
              Pilih Meja Sekarang
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {myBookings.map((b) => {
              const st = stations.find((s) => s.id === b.station_id);
              const isPaid =
                b.payment_status === "paid" ||
                b.status === "confirmed" ||
                b.status === "checked_in";
              const isCancelled = b.status === "cancelled";

              return (
                <Link
                  key={b.id}
                  href={`/booking/${b.code}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors hover:bg-white/[0.03]"
                  style={{ borderColor: "var(--border-ink)" }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#38BDF8]">
                        {b.code}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isCancelled
                            ? "bg-rose-500/15 text-rose-300"
                            : isPaid
                              ? "bg-emerald-400/15 text-emerald-300"
                              : "bg-amber-400/15 text-amber-300"
                        }`}
                      >
                        {isCancelled
                          ? "Dibatalkan"
                          : isPaid
                            ? "Lunas"
                            : "Menunggu Pembayaran"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold">
                      {st?.name ?? "Meja Rental.in"} ·{" "}
                      <span style={{ color: "var(--ink-muted)" }}>
                        {formatTimeRange(b.start_at, b.end_at)}
                      </span>
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-300">
                    Lihat Struk
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Data Pemesan Tersimpan di Cookie/Browser */}
      <form
        onSubmit={handleSave}
        className="sticker-box space-y-4 rounded-3xl p-5"
      >
        <div>
          <h2 className="font-display text-lg">Data Pemesan Default</h2>
          <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
            Disimpan di perangkat ini agar tidak perlu mengetik ulang saat
            booking.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="akun-nick" className="text-xs font-bold">
              Nama Pemesan
            </label>
            <input
              id="akun-nick"
              type="text"
              maxLength={32}
              placeholder="Contoh: Raka"
              value={nickname}
              onChange={(e) => setDraftNick(e.target.value)}
              className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#38BDF8]"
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
              className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm font-semibold outline-none focus:border-[#38BDF8]"
              style={{
                backgroundColor: "var(--paper)",
                borderColor: "var(--border-ink)",
              }}
            />
          </div>
        </div>

        <button
          type="submit"
          className="rounded-xl bg-white/10 px-5 py-2.5 text-xs font-bold transition-colors hover:bg-white/15"
        >
          {saved ? "Tersimpan ✓" : "Simpan Data Pemesan"}
        </button>
      </form>
    </div>
  );
}

export default function AkunPage() {
  return (
    <Suspense fallback={<AkunLoading />}>
      <PesananContent />
    </Suspense>
  );
}
