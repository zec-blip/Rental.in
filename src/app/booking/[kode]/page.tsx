"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import FadeContent from "@/components/ui/FadeContent";
import { Kosi } from "@/components/ui/Kosi";
import SlideCommit from "@/components/ui/SlideCommit";
import { formatRupiah } from "@/lib/domain/codes";
import { useVenue } from "@/lib/realtime/VenueProvider";

interface PaymentMethod {
  id: string;
  name: string;
  subtitle: string;
  logo: string;
  group: "ewallet" | "bank";
}

const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "qris",
    name: "QRIS",
    subtitle: "Scan semua aplikasi e-wallet & mobile banking",
    logo: "/payments/qris.png",
    group: "ewallet",
  },
  {
    id: "gopay",
    name: "GoPay",
    subtitle: "Bayar instan lewat aplikasi Gojek / GoPay",
    logo: "/payments/gopay.png",
    group: "ewallet",
  },
  {
    id: "dana",
    name: "DANA",
    subtitle: "Saldo DANA atau kartu tersimpan",
    logo: "/payments/dana.png",
    group: "ewallet",
  },
  {
    id: "shopeepay",
    name: "ShopeePay",
    subtitle: "Pembayaran cepat via ShopeePay",
    logo: "/payments/shopeepay.png",
    group: "ewallet",
  },
  {
    id: "ovo",
    name: "OVO",
    subtitle: "Bayar langsung dengan OVO Cash",
    logo: "/payments/ovo.png",
    group: "ewallet",
  },
  {
    id: "bca",
    name: "BCA Virtual Account",
    subtitle: "Transfer otomatis via m-BCA / KlikBCA",
    logo: "/payments/bca.png",
    group: "bank",
  },
  {
    id: "mandiri",
    name: "Mandiri Virtual Account",
    subtitle: "Bayar via Livin' by Mandiri",
    logo: "/payments/mandiri.png",
    group: "bank",
  },
  {
    id: "bri",
    name: "BRI Virtual Account",
    subtitle: "Bayar via BRImo / ATM BRI",
    logo: "/payments/bri.png",
    group: "bank",
  },
  {
    id: "bni",
    name: "BNI Virtual Account",
    subtitle: "Bayar via BNI Mobile Banking",
    logo: "/payments/bni.png",
    group: "bank",
  },
];

function DeterministicQrSvg({ code }: { code: string }) {
  const cells: boolean[] = [];
  for (let i = 0; i < 81; i++) {
    const ch = code.charCodeAt(i % Math.max(1, code.length)) || 65;
    cells.push((ch + i * 7) % 3 === 0);
  }
  return (
    <svg
      width="104"
      height="104"
      viewBox="0 0 90 90"
      className="rounded-xl bg-white p-1.5"
      aria-label={`QR Tiket ${code}`}
    >
      {cells.map((filled, idx) => {
        if (!filled) return null;
        const x = (idx % 9) * 10;
        const y = Math.floor(idx / 9) * 10;
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width="9"
            height="9"
            fill="#0B0F17"
            rx="1.5"
          />
        );
      })}
    </svg>
  );
}

function formatDurationId(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0 && m > 0) return `${h} jam ${m} menit`;
  if (h > 0) return `${h} jam`;
  return `${m} menit`;
}

function BookingTicketContent() {
  const params = useParams<{ kode: string }>();
  const code = (params.kode ?? "").toUpperCase();
  const {
    isDemoLocal,
    bookings,
    stations,
    games,
    currentUser,
    refreshVenueData,
    markLocalBookingPaid,
  } = useVenue();

  const [fetchedBooking, setFetchedBooking] = useState<
    (typeof bookings)[number] | null
  >(null);
  const [lookupDoneCode, setLookupDoneCode] = useState<string | null>(null);
  const [selectedMethodId, setSelectedMethodId] = useState("qris");
  const [paidOverride, setPaidOverride] = useState(false);
  const [paidAtOverride, setPaidAtOverride] = useState<string>("");
  const [orderIdOverride, setOrderIdOverride] = useState<string>("");
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [remainingPaySec, setRemainingPaySec] = useState(600);

  const booking = bookings.find((b) => b.code === code) ?? fetchedBooking;
  const loadingLookup = !isDemoLocal && Boolean(code) && !booking && lookupDoneCode !== code;
  const isAlreadyConfirmed =
    booking?.status === "confirmed" || booking?.status === "checked_in";
  const paid = paidOverride || Boolean(isAlreadyConfirmed);

  useEffect(() => {
    if (isDemoLocal || !code) return;
    let active = true;
    fetch(`/api/bookings?code=${encodeURIComponent(code)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; booking?: (typeof bookings)[number] } | null) => {
        if (!active) return;
        if (json?.ok && json.booking) {
          setFetchedBooking(json.booking);
          if (json.booking.payment_method) {
            setSelectedMethodId(json.booking.payment_method);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLookupDoneCode(code);
      });
    return () => {
      active = false;
    };
  }, [isDemoLocal, code]);

  useEffect(() => {
    if (!booking?.expires_at || paid) return;
    const syncRemaining = () => {
      const sec = Math.max(
        0,
        Math.floor((Date.parse(booking.expires_at!) - Date.now()) / 1000)
      );
      setRemainingPaySec(sec);
    };
    syncRemaining();
    const id = setInterval(syncRemaining, 1000);
    return () => clearInterval(id);
  }, [booking?.expires_at, paid]);

  useEffect(() => {
    if (booking?.expires_at || paid) return;
    const id = setInterval(() => {
      setRemainingPaySec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [booking?.expires_at, paid]);

  const station = stations.find((s) => s.id === booking?.station_id);
  const game = games.find((g) => g.id === booking?.game_id);

  if (!booking && loadingLookup) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center text-sm text-slate-400">
        Memuat detail tiket {code}...
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-12 text-center">
        <Kosi size={84} mood="dazed" className="mx-auto" />
        <h1 className="font-display text-3xl">Tiket Tidak Ditemukan</h1>
        <Link
          href="/denah"
          className="inline-block rounded-full bg-[#CFE9FF] px-6 py-3 text-sm font-bold text-[#0B0F17]"
        >
          Kembali ke Denah
        </Link>
      </div>
    );
  }

  const startDate = new Date(booking.start_at);
  const endDate = new Date(booking.end_at);
  const durationMinutes = Math.max(
    15,
    Math.round((endDate.getTime() - startDate.getTime()) / 60000)
  );
  const totalPrice =
    booking.amount_idr && booking.amount_idr > 0
      ? booking.amount_idr
      : Math.round(
          ((station?.price_per_hour ?? 10000) / 60) * durationMinutes
        );

  const effectiveMethodId = booking.payment_method ?? selectedMethodId;
  const selectedMethod =
    PAYMENT_METHODS.find((m) => m.id === effectiveMethodId) ?? PAYMENT_METHODS[0];
  const orderId =
    orderIdOverride ||
    booking.order_id ||
    `ORD-${booking.code}-${startDate
      .getHours()
      .toString()
      .padStart(2, "0")}${startDate.getMinutes().toString().padStart(2, "0")}`;

  const fmtDateTime = (isoOrDate: string | Date) =>
    new Date(isoOrDate).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const paidAt =
    paidAtOverride ||
    (booking.paid_at ? fmtDateTime(booking.paid_at) : fmtDateTime(new Date()));

  const fmtTime = (d: Date) =>
    d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  const fmtDate = startDate.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const handlePaymentConfirm = async () => {
    setPaymentError(null);
    if (isDemoLocal) {
      await new Promise((resolve) => setTimeout(resolve, 900));
      const nowIso = new Date().toISOString();
      markLocalBookingPaid(booking.code, selectedMethodId, orderId, nowIso);
      setPaidAtOverride(fmtDateTime(nowIso));
      return;
    }

    const res = await fetch("/api/payments/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingCode: booking.code,
        methodId: selectedMethodId,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      redirectUrl?: string | null;
      orderId?: string;
      paidAt?: string;
    };

    if (!res.ok || !json.ok) {
      const msg = json.error ?? "Pembayaran gagal diproses.";
      setPaymentError(msg);
      throw new Error(msg);
    }

    if (json.redirectUrl) {
      window.location.assign(json.redirectUrl);
      return;
    }

    if (json.orderId) setOrderIdOverride(json.orderId);
    if (json.paidAt) setPaidAtOverride(fmtDateTime(json.paidAt));
    await refreshVenueData();
  };

  const handlePaymentDone = () => {
    if (!paidAtOverride) {
      setPaidAtOverride(fmtDateTime(new Date()));
    }
    setPaidOverride(true);
  };

  const ewalletMethods = PAYMENT_METHODS.filter((m) => m.group === "ewallet");
  const bankMethods = PAYMENT_METHODS.filter((m) => m.group === "bank");

  const payMin = String(Math.floor(remainingPaySec / 60)).padStart(2, "0");
  const paySec = String(remainingPaySec % 60).padStart(2, "0");

  const renderMethodRow = (method: PaymentMethod) => {
    const active = selectedMethodId === method.id;
    return (
      <button
        key={method.id}
        type="button"
        onClick={() => setSelectedMethodId(method.id)}
        className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-all duration-300 ${
          active
            ? "bg-[#38BDF8]/[0.12] opacity-100"
            : "bg-transparent opacity-80 hover:bg-white/[0.04] hover:opacity-100"
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-9 w-16 shrink-0 items-center justify-center rounded-lg bg-white px-2 py-1">
            <Image
              src={method.logo}
              alt={method.name}
              width={120}
              height={48}
              unoptimized
              className="h-5 w-auto object-contain"
            />
          </div>
          <div>
            <p className="text-sm font-bold text-white">{method.name}</p>
            <p className="text-[11px] text-slate-400">{method.subtitle}</p>
          </div>
        </div>
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
            active ? "bg-[#38BDF8]" : "bg-white/10"
          }`}
        >
          {active && <span className="h-2 w-2 rounded-full bg-[#0B0F17]" />}
        </span>
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:px-6">
      {!paid ? (
        <FadeContent
          effect="mist"
          duration={1.8}
          ease="power2.out"
          trigger="mount"
        >
          <div className="space-y-6">
            {/* Ringkasan Pesanan (bersih tanpa card/outline) */}
            <div className="pb-2">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#38BDF8]">
                  Checkout Booking · {booking.code}
                </span>
                <div className="flex items-baseline gap-2.5">
                  <span className="text-xs font-semibold text-slate-400">
                    Menunggu Pembayaran
                  </span>
                  <span className="font-mono text-2xl font-extrabold tabular-nums text-rose-500 sm:text-3xl">
                    {payMin}:{paySec}
                  </span>
                </div>
              </div>
              <h1 className="font-display mt-2 text-2xl text-white sm:text-3xl">
                {station?.name ?? "Meja Rental.in"}
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                {station?.type === "vip"
                  ? "VIP Room · PS5"
                  : station?.type === "board"
                    ? "Area Board Game"
                    : "Reguler · PS4"}{" "}
                · Lantai {station?.floor ?? 1} · {fmtTime(startDate)}–
                {fmtTime(endDate)} WIB ({formatDurationId(durationMinutes)}) ·{" "}
                {booking.party_size} orang
              </p>
              {game && (
                <p className="mt-1 text-xs text-slate-400">
                  Game pilihan:{" "}
                  <span className="text-slate-200">{game.title}</span>
                </p>
              )}
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-xs text-slate-400">Total Tagihan</span>
                <span className="font-mono text-2xl font-extrabold text-white">
                  {formatRupiah(totalPrice)}
                </span>
              </div>
              <div className="mt-5 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            </div>

            {/* Metode Pembayaran: QRIS & E-Wallet (tanpa card/outline) */}
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                QRIS & Dompet Digital
              </p>
              <div className="space-y-1">
                {ewalletMethods.map(renderMethodRow)}
              </div>
            </div>

            {/* Metode Pembayaran: Bank Transfer (tanpa card/outline) */}
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Transfer Bank (Virtual Account)
              </p>
              <div className="space-y-1">
                {bankMethods.map(renderMethodRow)}
              </div>
            </div>

            {/* SlideCommit Payment Slider */}
            <div className="flex flex-col items-center gap-2 pt-2">
              {booking.status === "cancelled" || remainingPaySec === 0 ? (
                <div className="w-full rounded-2xl bg-rose-500/15 p-4 text-center text-xs font-bold text-rose-300">
                  Batas pembayaran 10 menit telah habis dan meja telah dilepas kembali.{" "}
                  <Link href="/denah" className="underline text-white">
                    Pilih jadwal lagi →
                  </Link>
                </div>
              ) : (
                <SlideCommit
                  label={`Geser untuk bayar ${formatRupiah(totalPrice)}`}
                  doneLabel="Pembayaran Berhasil"
                  errorLabel="Pembayaran gagal"
                  onConfirm={handlePaymentConfirm}
                  onDone={handlePaymentDone}
                  trackColor="#181D29"
                  handleColor="#CFE9FF"
                  successColor="#22C55E"
                  dangerColor="#E5484D"
                  width={320}
                  height={56}
                  radius={28}
                  speed={42}
                  holdMs={0}
                />
              )}
              {paymentError && (
                <p className="text-xs font-semibold text-rose-400">
                  {paymentError}
                </p>
              )}
              <p className="text-[11px] text-slate-400">
                Metode dipilih:{" "}
                <span className="font-semibold text-white">
                  {selectedMethod.name}
                </span>
              </p>
            </div>
          </div>
        </FadeContent>
      ) : (
        /* Professional Digital Receipt after Payment */
        <FadeContent
          key="receipt"
          effect="mist"
          duration={1.8}
          ease="power2.out"
          trigger="mount"
        >
          <div className="overflow-hidden rounded-3xl bg-[#0F131C]/90 shadow-2xl backdrop-blur-md">
            {/* Receipt Header */}
            <div className="bg-[#141925]/80 px-6 py-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-300">
                  ✓ Pembayaran Lunas
                </span>
                <span className="font-mono text-xs text-slate-400">
                  {paidAt} WIB
                </span>
              </div>
              <h1 className="font-display mt-3 text-2xl text-white">
                Struk Resmi Booking Rental.in
              </h1>
              <p className="mt-0.5 font-mono text-xs text-slate-400">
                Order ID: <span className="text-slate-200">{orderId}</span>
              </p>
            </div>

            {/* Receipt Details Table */}
            <div className="space-y-4 px-6 py-5 text-sm">
              <div className="grid grid-cols-2 gap-y-3 text-xs">
                <div>
                  <p className="text-slate-400">Atas Nama</p>
                  <p className="mt-0.5 font-bold text-white">
                    {booking.customer_name || currentUser.nickname}
                  </p>
                  {(booking.customer_phone || currentUser.phone || currentUser.email) && (
                    <p className="text-[11px] font-mono text-slate-400">
                      {booking.customer_phone || currentUser.phone || currentUser.email}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-slate-400">Kode Booking</p>
                  <p className="mt-0.5 font-mono text-lg font-extrabold tracking-widest text-[#38BDF8]">
                    {booking.code}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">Ruang / Meja</p>
                  <p className="mt-0.5 font-bold text-white">
                    {station?.name ?? "Meja Rental.in"}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {station?.type === "vip"
                      ? "VIP Room · PS5"
                      : station?.type === "board"
                        ? "Meja Board Game"
                        : "Reguler · PS4"}{" "}
                    · Lantai {station?.floor ?? 1}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400">Jumlah Pemain</p>
                  <p className="mt-0.5 font-bold text-white">
                    {booking.party_size} Orang
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">Tanggal</p>
                  <p className="mt-0.5 font-semibold text-slate-200">
                    {fmtDate}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400">Jam & Durasi</p>
                  <p className="mt-0.5 font-mono font-bold text-white">
                    {fmtTime(startDate)}–{fmtTime(endDate)} WIB
                  </p>
                  <p className="text-[11px] text-[#38BDF8]">
                    {formatDurationId(durationMinutes)}
                  </p>
                </div>
              </div>

              {/* Metode Pembayaran */}
              <div className="h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-slate-400">Metode Pembayaran</span>
                <div className="flex items-center gap-2">
                  <div className="flex h-6 items-center rounded bg-white px-1.5">
                    <Image
                      src={selectedMethod.logo}
                      alt={selectedMethod.name}
                      width={96}
                      height={36}
                      unoptimized
                      className="h-3.5 w-auto object-contain"
                    />
                  </div>
                  <span className="font-bold text-white">
                    {selectedMethod.name}
                  </span>
                </div>
              </div>

              {/* Rincian Biaya */}
              <div className="h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
              <div className="space-y-1.5 pt-1 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>
                    Tarif ({formatRupiah(station?.price_per_hour ?? 10000)}/jam ×{" "}
                    {formatDurationId(durationMinutes)})
                  </span>
                  <span className="font-mono text-slate-200">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Biaya Layanan</span>
                  <span className="font-mono text-slate-200">Rp 0</span>
                </div>
                <div className="flex justify-between pt-1.5 text-sm font-extrabold text-white">
                  <span>Total Dibayar</span>
                  <span className="font-mono text-[#38BDF8]">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>
              </div>

              {/* QR Check-in */}
              <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#141925] p-4">
                <div className="space-y-1 text-xs">
                  <p className="font-bold text-white">Siap Check-in di Kasir</p>
                  <p className="leading-relaxed text-slate-400">
                    Tunjukkan kode booking atau QR ini kepada petugas saat tiba
                    di lokasi.
                  </p>
                </div>
                <DeterministicQrSvg code={booking.code} />
              </div>

              <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                <Link
                  href="/denah"
                  className="flex-1 rounded-full bg-[#CFE9FF] py-3 text-center text-sm font-extrabold text-[#0B0F17]"
                >
                  Kembali ke Denah
                </Link>
                <Link
                  href="/akun"
                  className="flex-1 rounded-full border border-white/15 bg-white/5 py-3 text-center text-sm font-bold text-white hover:bg-white/10"
                >
                  Lihat Riwayat Akun
                </Link>
              </div>
            </div>
          </div>
        </FadeContent>
      )}
    </div>
  );
}

export default function BookingTicketPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm">Memuat halaman booking...</div>
      }
    >
      <BookingTicketContent />
    </Suspense>
  );
}
