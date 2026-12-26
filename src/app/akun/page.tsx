"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import AkunLoading from "./loading";
import { TalFoodHistoryPanel } from "@/components/food/TalFoodHistoryPanel";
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
  const searchParams = useSearchParams();
  const notice = searchParams.get("notice");
  const authError = searchParams.get("auth_error");
  const initialOrderId = searchParams.get("order") ?? "";
  const initialTab = searchParams.get("tab") === "talfood" ? "talfood" : "rental";
  const [historyTab, setHistoryTab] = useState<"rental" | "talfood">(initialTab);

  const {
    currentUser,
    setCurrentUserProfile,
    bookings,
    stations,
    refreshVenueData,
  } = useVenue();

  const [draftNick, setDraftNick] = useState<string | null>(null);
  const [draftPhone, setDraftPhone] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [recoverCode, setRecoverCode] = useState("");
  const [recoverLast4, setRecoverLast4] = useState("");
  const [recoverLoading, setRecoverLoading] = useState(false);
  const [recoverError, setRecoverError] = useState<string | null>(null);
  const [recoveredCode, setRecoveredCode] = useState<string | null>(null);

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
          className="rounded-2xl border p-4 text-xs font-semibold"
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

      {/* Tab Switcher: Rental PS | Tal.Food */}
      <div className="inline-flex rounded-full border border-[#232A38] bg-[#121722] p-1">
        <button
          type="button"
          onClick={() => setHistoryTab("rental")}
          className={`cursor-pointer rounded-full px-5 py-2 text-xs font-extrabold transition-colors ${
            historyTab === "rental"
              ? "bg-[#38BDF8] text-[#0B0F17]"
              : "text-slate-300 hover:text-white"
          }`}
        >
          Rental PS
        </button>
        <button
          type="button"
          onClick={() => setHistoryTab("talfood")}
          className={`cursor-pointer rounded-full px-5 py-2 text-xs font-extrabold transition-colors ${
            historyTab === "talfood"
              ? "bg-[#FFD60A] text-[#0B0F17]"
              : "text-slate-300 hover:text-white"
          }`}
        >
          Tal.Food
        </button>
      </div>

      {historyTab === "talfood" ? (
        <TalFoodHistoryPanel initialOrderId={initialOrderId} />
      ) : (
        /* Daftar Pesanan Tersimpan (tanpa card) */
        <div>
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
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
          <div className="divide-y divide-white/10">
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
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 transition-colors hover:bg-white/[0.02]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#38BDF8] sm:text-sm">
                        {b.order_id ?? b.code}
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          isCancelled
                            ? "text-rose-400"
                            : isPaid
                              ? "text-emerald-300"
                              : "text-amber-300"
                        }`}
                      >
                        ·{" "}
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
                    Lihat Struk →
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* Lacak / Pulihkan Tiket Tanpa Login */}
      <div className="sticker-box rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold">
              Lacak / Pulihkan Tiket
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: "var(--ink-muted)" }}>
              Tutup browser atau ganti HP? Masukkan Kode Booking & 4 digit
              terakhir nomor WhatsApp untuk mengembalikan tiket ke daftar ini.
            </p>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setRecoverError(null);
            setRecoveredCode(null);
            if (!recoverCode.trim() || recoverLast4.trim().length !== 4) {
              setRecoverError(
                "Isi kode booking dan tepat 4 digit terakhir nomor WhatsApp."
              );
              return;
            }
            setRecoverLoading(true);
            try {
              const res = await fetch("/api/bookings/recover", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  code: recoverCode.trim(),
                  last4Wa: recoverLast4.trim(),
                }),
              });
              const data = await res.json();
              if (!res.ok || !data.ok) {
                setRecoverError(data.error ?? "Tiket tidak ditemukan.");
                return;
              }
              setRecoveredCode(data.booking?.code ?? recoverCode.trim().toUpperCase());
              setRecoverCode("");
              setRecoverLast4("");
              await refreshVenueData();
            } catch {
              setRecoverError("Gagal menghubungi server.");
            } finally {
              setRecoverLoading(false);
            }
          }}
          className="mt-4 grid gap-3 sm:grid-cols-3"
        >
          <input
            type="text"
            value={recoverCode}
            onChange={(e) => setRecoverCode(e.target.value.toUpperCase())}
            placeholder="Kode Booking (mis. RN84A2)"
            className="rounded-xl border border-white/10 bg-[#0B0E16] px-3.5 py-2.5 font-mono text-xs text-white uppercase placeholder:normal-case placeholder:text-slate-500 focus:border-[#38BDF8]/50 focus:outline-none"
          />
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={recoverLast4}
            onChange={(e) =>
              setRecoverLast4(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
            placeholder="4 digit terakhir WA (mis. 7890)"
            className="rounded-xl border border-white/10 bg-[#0B0E16] px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-slate-500 focus:border-[#38BDF8]/50 focus:outline-none"
          />
          <button
            type="submit"
            disabled={recoverLoading}
            className="rounded-xl bg-[#CFE9FF] px-4 py-2.5 text-xs font-extrabold text-[#0B0F17] disabled:opacity-50"
          >
            {recoverLoading ? "Mencari..." : "Pulihkan Tiket →"}
          </button>
        </form>

        {recoverError && (
          <p className="mt-2.5 text-xs font-semibold text-rose-400">
            {recoverError}
          </p>
        )}
        {recoveredCode && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
            <span>
              Tiket <strong className="font-mono">{recoveredCode}</strong> berhasil
              dipulihkan ke browser ini!
            </span>
            <Link
              href={`/booking/${encodeURIComponent(recoveredCode)}`}
              className="font-extrabold underline"
            >
              Buka Struk →
            </Link>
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
