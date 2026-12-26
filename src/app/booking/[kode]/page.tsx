"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { BookingReceiptSkeleton } from "@/components/booking/BookingReceiptSkeleton";
import { RealBookingQr } from "@/components/booking/RealBookingQr";
import { SessionCompanionPanel } from "@/components/booking/SessionCompanionPanel";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { motion } from "motion/react";
import { Kosi } from "@/components/ui/Kosi";
import SlideCommit from "@/components/ui/SlideCommit";
import { formatRupiah } from "@/lib/domain/codes";
import {
  formatDateLongWib,
  formatDateTimeWib,
  formatTimeWib,
} from "@/lib/domain/dateFormat";
import { findPackageByMinutes, getPackagePrice } from "@/lib/domain/schedule";
import { useVenue, useVenueClock } from "@/lib/realtime/VenueProvider";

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
  const [remainingPaySec, setRemainingPaySec] = useState(300);
  const [agreedNoRefund, setAgreedNoRefund] = useState(false);
  const [realtimeDisconnected, setRealtimeDisconnected] = useState(false);
  const expireTriggeredRef = useRef(false);

  const localMatch = bookings.find((b) => b.code === code) ?? null;
  // Merge fetchedBooking on top so cancel_reason, cancelled_at, refund_status, and admin_whatsapp are never shadowed
  const booking = localMatch && fetchedBooking
    ? { ...localMatch, ...fetchedBooking }
    : fetchedBooking ?? localMatch;
  const loadingLookup = !isDemoLocal && Boolean(code) && !booking && lookupDoneCode !== code;
  const nowMs = useVenueClock();
  const isCancelled = booking?.status === "cancelled";
  const isNoShow = booking?.status === "no_show";
  const isDone = booking?.status === "done";
  const isPaidServer = booking?.payment_status === "paid" || paidOverride;
  const isScheduleExpired = Boolean(
    booking?.end_at && Date.parse(booking.end_at) <= nowMs
  );
  const showReceiptView = Boolean(
    booking &&
      (isPaidServer || booking.status === "confirmed" || booking.status === "checked_in" || isDone || isCancelled || isNoShow)
  );
  const cancelReason = (() => {
    const b = booking as { cancel_reason?: string | null; payment_payload?: { cancel_reason?: string } | null } | null;
    if (typeof b?.cancel_reason === "string" && b.cancel_reason.trim()) return b.cancel_reason.trim();
    if (typeof b?.payment_payload?.cancel_reason === "string" && b.payment_payload.cancel_reason.trim()) {
      return b.payment_payload.cancel_reason.trim();
    }
    return null;
  })();
  const paid = isPaidServer;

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

  // Two-way Realtime sync for this booking (no "Live" label, show banner only if disconnected)
  useEffect(() => {
    if (isDemoLocal || !code || !isSupabaseConfigured()) return;

    const refetchBooking = () => {
      fetch(`/api/bookings?code=${encodeURIComponent(code)}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json: { ok?: boolean; booking?: (typeof bookings)[number] } | null) => {
          if (json?.ok && json.booking) {
            setFetchedBooking(json.booking);
          }
        })
        .catch(() => {});
    };

    const pollId = window.setInterval(refetchBooking, 10000);
    const sb = getSupabaseBrowserClient();
    if (!sb) return () => window.clearInterval(pollId);

    const channel = sb
      .channel(`booking-ticket-${code}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings", filter: `code=eq.${code}` },
        () => {
          refetchBooking();
          void refreshVenueData();
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setRealtimeDisconnected(false);
          refetchBooking();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setRealtimeDisconnected(true);
        }
      });

    return () => {
      window.clearInterval(pollId);
      void sb.removeChannel(channel);
    };
  }, [isDemoLocal, code, refreshVenueData]);

  useEffect(() => {
    if (!booking?.expires_at || paid) return;
    const syncRemaining = () => {
      const sec = Math.max(
        0,
        Math.floor((Date.parse(booking.expires_at!) - Date.now()) / 1000)
      );
      setRemainingPaySec(sec);
      if (sec === 0 && !expireTriggeredRef.current && booking.status === "pending") {
        expireTriggeredRef.current = true;
        if (!isDemoLocal) {
          fetch("/api/cron/expire", { method: "POST" })
            .then(() => refreshVenueData())
            .catch(() => {});
        }
      }
    };
    syncRemaining();
    const id = setInterval(syncRemaining, 1000);
    return () => clearInterval(id);
  }, [booking?.expires_at, booking?.status, paid, isDemoLocal, refreshVenueData]);

  useEffect(() => {
    if (booking?.expires_at || paid) return;
    const id = setInterval(() => {
      setRemainingPaySec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [booking?.expires_at, paid]);

  const station = stations.find((s) => s.id === booking?.station_id);

  if (!booking && loadingLookup) {
    return <BookingReceiptSkeleton />;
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
  const matchedPackage = findPackageByMinutes(durationMinutes);
  const totalPrice =
    booking.amount_idr && booking.amount_idr > 0
      ? booking.amount_idr
      : getPackagePrice(station?.price_per_hour ?? 10000, durationMinutes);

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

  const fmtDateTime = (isoOrDate: string | Date) => formatDateTimeWib(isoOrDate);

  const paidAt =
    paidAtOverride ||
    (booking.paid_at ? fmtDateTime(booking.paid_at) : fmtDateTime(booking.start_at));

  const fmtTime = (d: Date) => formatTimeWib(d);
  const fmtDate = formatDateLongWib(startDate);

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
      paid?: boolean;
      mode?: string;
      message?: string;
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

    // Without payment gateway, booking stays unpaid until cashier confirms
    if (json.mode === "manual" && json.paid === false) {
      setPaymentError(
        json.message ?? "Metode tersimpan. Status: Belum bayar — silakan bayar di kasir."
      );
      return;
    }
  };

  const handlePaymentDone = () => {
    if (booking.payment_status !== "paid" && booking.status !== "confirmed" && booking.status !== "checked_in") {
      return;
    }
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
        className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors duration-150 ${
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

  const isExpiredOrCancelled =
    !showReceiptView &&
    (isCancelled || isNoShow || isScheduleExpired || remainingPaySec === 0);

  const cancelledTitle = isCancelled
    ? isPaidServer
      ? "Dibatalkan (Sudah Bayar)"
      : "Booking Dibatalkan"
    : isNoShow
      ? "Tidak Datang"
      : isScheduleExpired
        ? "Kedaluwarsa"
        : "Waktu Pembayaran Habis";

  const cancelledDesc = isCancelled
    ? isPaidServer
      ? "Booking ini dibatalkan oleh admin meskipun pembayaran sudah tercatat. Hubungi kasir untuk bantuan atau proses refund."
      : "Booking ini telah dibatalkan oleh admin atau pemesan."
    : isNoShow
      ? "Jadwal berakhir tanpa check-in di lokasi."
      : isScheduleExpired
        ? "Jadwal bermain sudah lewat sehingga tiket tidak lagi aktif."
        : "Waktu pembayaran 5 menit telah habis. Booking otomatis dibatalkan dan meja dibuka kembali.";

  const cancelledMeta = booking as {
    cancel_reason?: string | null;
    cancelled_at?: string | null;
    refund_status?: string | null;
    admin_whatsapp?: string | null;
  } | null;
  const isRefunded = cancelledMeta?.refund_status === "refunded";
  const adminWaDigits = String(cancelledMeta?.admin_whatsapp ?? "").replace(/\D/g, "");
  const adminWaFormatted = adminWaDigits
    ? adminWaDigits.startsWith("0")
      ? `62${adminWaDigits.slice(1)}`
      : adminWaDigits
    : "";
  const adminWaHref = adminWaFormatted
    ? `https://wa.me/${adminWaFormatted}?text=${encodeURIComponent(
        `Halo, saya mau tanya booking ${booking.code} yang dibatalkan.`
      )}`
    : null;

  return (
    <div className={`mx-auto px-4 py-8 sm:px-6 ${showReceiptView ? "max-w-[1040px]" : "max-w-xl"}`}>
      {!showReceiptView ? (
        <motion.div
          key="checkout"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="space-y-6">
            {/* Ringkasan Pesanan (bersih tanpa card/outline) */}
            <div className="pb-2">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#38BDF8]">
                  Checkout Booking · {booking.code}
                </span>
                {isExpiredOrCancelled ? (
                  <span className="text-sm font-extrabold text-rose-500">
                    {cancelledTitle}
                  </span>
                ) : (
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-xs font-semibold text-slate-400">
                      Menunggu Pembayaran
                    </span>
                    <span className="font-mono text-2xl font-extrabold tabular-nums text-rose-500 sm:text-3xl">
                      {payMin}:{paySec}
                    </span>
                  </div>
                )}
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
                · Lantai {station?.floor ?? 1} ·{" "}
                {matchedPackage ? `Paket ${matchedPackage.name} · ` : ""}
                {fmtTime(startDate)}–{fmtTime(endDate)} WIB (
                {formatDurationId(durationMinutes)})
              </p>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-xs text-slate-400">Total Tagihan</span>
                <span className="font-mono text-2xl font-extrabold text-white">
                  {formatRupiah(totalPrice)}
                </span>
              </div>
              <div className="mt-5 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            </div>

            {isExpiredOrCancelled ? (
              <div className="space-y-4 py-4 text-center">
                <p className="text-sm font-semibold text-rose-400">
                  {cancelledDesc}
                </p>
                <div className="flex flex-col justify-center gap-2 sm:flex-row">
                  <Link
                    href="/denah"
                    className="rounded-full bg-[#CFE9FF] px-6 py-3 text-sm font-extrabold text-[#0B0F17]"
                  >
                    Pilih Jadwal Lagi
                  </Link>
                  <Link
                    href="/akun"
                    className="rounded-full bg-white/10 px-6 py-3 text-sm font-bold text-white hover:bg-white/15"
                  >
                    Pesanan Anda
                  </Link>
                </div>
              </div>
            ) : (
              <>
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

                {/* Kebijakan Non-Refund (Teks Merah Polos + Checkbox, tanpa card/glow) */}
                <div className="flex flex-col items-center gap-3 pt-2">
                  <label className="flex w-full cursor-pointer items-start gap-2.5 px-1 text-left">
                    <input
                      type="checkbox"
                      checked={agreedNoRefund}
                      onChange={(e) => setAgreedNoRefund(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded accent-rose-500"
                    />
                    <span className="text-xs font-semibold leading-relaxed text-rose-400">
                      Pembayaran yang sudah berhasil bersifat final dan tidak
                      dapat di-refund, kecuali terdapat kendala teknis atau
                      alasan khusus dengan mengajukan tiket refund beserta
                      alasannya.
                    </span>
                  </label>

                  <div className="relative flex items-center justify-center">
                    <div
                      className={`transition-opacity duration-200 ${
                        agreedNoRefund
                          ? "opacity-100"
                          : "pointer-events-none select-none opacity-45"
                      }`}
                    >
                      <SlideCommit
                        label={`Geser untuk bayar ${formatRupiah(totalPrice)}`}
                        doneLabel="Pembayaran Berhasil"
                        errorLabel="Pembayaran gagal"
                        onConfirm={handlePaymentConfirm}
                        onDone={handlePaymentDone}
                        trackColor={agreedNoRefund ? "#181D29" : "#4A1520"}
                        handleColor={agreedNoRefund ? "#CFE9FF" : "#FB7185"}
                        successColor="#22C55E"
                        dangerColor="#E5484D"
                        width={320}
                        height={56}
                        radius={28}
                        speed={42}
                        holdMs={0}
                      />
                    </div>
                    {!agreedNoRefund && (
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-[11px] font-bold text-rose-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
                        Mohon setujui ketentuan non-refund di atas
                      </span>
                    )}
                  </div>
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
              </>
            )}
          </div>
        </motion.div>
      ) : (
        /* Professional 2-Column PC Receipt Layout (max 1040px, QR sticky right on PC, top on HP) */
        <motion.div
          key="receipt"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-8">
            {/* RIGHT ON PC (STICKY), TOP ON HP: QR or Active Session Panel */}
            <div className="order-first lg:order-last lg:sticky lg:top-20">
              <div className="rounded-3xl border border-[#232A38] bg-[#121722] p-5 sm:p-6">
                {realtimeDisconnected && (
                  <p className="mb-3 rounded-lg bg-amber-500/15 px-3 py-2 text-center text-xs font-semibold text-amber-200">
                    Koneksi terputus — menyambung ulang...
                  </p>
                )}

                {isCancelled || isNoShow ? (
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F87171]/15 text-sm font-black text-[#F87171]"
                      >
                        ✕
                      </span>
                      <h2 className="pt-1 font-display text-xl font-extrabold text-[#F87171]">
                        Booking dibatalkan
                      </h2>
                      <p className="font-mono text-[11px] text-[#8B93A3]">
                        {cancelledMeta?.cancelled_at
                          ? `Dibatalkan ${formatDateTimeWib(cancelledMeta.cancelled_at)}`
                          : "Status: Dibatalkan"}
                      </p>
                    </div>

                    <div className="space-y-1 border-t border-[#232A38] pt-4">
                      <p className="text-[11px] font-semibold text-[#8B93A3]">
                        Alasan pembatalan
                      </p>
                      <p className="text-base font-bold leading-snug text-white">
                        {cancelReason || "Alasan belum dicatat, hubungi admin"}
                      </p>
                    </div>

                    {isPaidServer && (
                      <div className="space-y-3 border-t border-[#232A38] pt-4">
                        <div>
                          <p className="text-[11px] font-semibold text-[#8B93A3]">
                            {isRefunded ? "Dana telah dikembalikan" : "Menunggu pengembalian dana"}
                          </p>
                          <p className="mt-0.5 font-mono text-2xl font-extrabold text-white">
                            {formatRupiah(totalPrice)}
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center">
                            {[0, 1, 2].map((idx) => {
                              const activeStep = isRefunded ? 2 : 1;
                              return (
                                <div key={idx} className={`flex items-center ${idx < 2 ? "flex-1" : ""}`}>
                                  <span
                                    className={`h-2 w-2 shrink-0 rounded-full ${
                                      idx <= activeStep ? "bg-[#38BDF8]" : "bg-[#232A38]"
                                    }`}
                                  />
                                  {idx < 2 && (
                                    <span
                                      className={`h-0.5 flex-1 ${
                                        idx < activeStep ? "bg-[#38BDF8]" : "bg-[#232A38]"
                                      }`}
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          <div className="grid grid-cols-3 text-[10px] font-semibold text-[#8B93A3]">
                            <span className="text-left text-white">Dibatalkan</span>
                            <span className="text-center text-white">Diproses kasir</span>
                            <span className={`text-right ${isRefunded ? "text-white" : ""}`}>
                              Dana kembali
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    <p className="border-t border-[#232A38] pt-4 text-xs leading-relaxed text-[#B6C0D2]">
                      Admin akan menghubungi kamu untuk kelanjutan pembatalan
                      {isPaidServer ? " dan kompensasi dana." : "."} Jika ada pertanyaan atau komplain, silakan hubungi WhatsApp admin.
                    </p>

                    {adminWaHref && (
                      <div className="space-y-1.5">
                        <a
                          href={adminWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-11 w-full items-center justify-center rounded-full bg-[#CFE8FF] text-xs font-extrabold text-[#0B0F17] transition-transform active:scale-[0.97]"
                        >
                          Chat admin via WhatsApp
                        </a>
                        <p className="text-center font-mono text-[11px] text-[#8B93A3]">
                          +{adminWaFormatted}
                        </p>
                      </div>
                    )}
                  </div>
                ) : booking.status === "checked_in" ? (
                  <SessionCompanionPanel
                    booking={booking}
                    stationName={station?.name ?? booking.station_id}
                  />
                ) : isScheduleExpired ? (
                  <div className="py-6 text-center">
                    <p className="text-sm font-extrabold text-rose-400">Kedaluwarsa</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Jadwal bermain sudah lewat. QR check-in tidak aktif.
                    </p>
                  </div>
                ) : (
                  <RealBookingQr
                    bookingCode={booking.code}
                    isCheckedIn={false}
                    checkedInAtIso={booking.paid_at ?? booking.start_at}
                  />
                )}

                <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
                  {!(isCancelled || isNoShow) && (
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `Tiket Rental.in saya\nKode: ${booking.code}\nMeja: ${station?.name ?? booking.station_id}\nLink struk: ${
                          typeof window !== "undefined" ? window.location.href : ""
                        }`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 py-2.5 text-center text-xs font-extrabold text-emerald-300 transition-colors hover:bg-emerald-500/25"
                    >
                      Simpan Link ke WhatsApp
                    </a>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/denah"
                      className="rounded-full bg-[#CFE9FF] py-2.5 text-center text-xs font-extrabold text-[#0B0F17]"
                    >
                      Denah
                    </Link>
                    <Link
                      href="/akun"
                      className="rounded-full border border-white/15 bg-white/5 py-2.5 text-center text-xs font-bold text-white hover:bg-white/10"
                    >
                      Riwayat
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* LEFT ON PC (60%): Receipt details */}
            <div
              className="overflow-hidden rounded-3xl border border-[#232A38] bg-[#121722] shadow-2xl"
              style={{
                backgroundImage:
                  "radial-gradient(ellipse 80% 45% at 80% 0%, rgba(56,189,248,0.08), transparent 65%)",
              }}
            >
              {/* Receipt Header */}
              <div className="px-6 pt-5 pb-4">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold ${
                      isCancelled || isNoShow
                        ? "text-[#F87171]"
                        : isScheduleExpired
                          ? "text-rose-400"
                          : paid
                            ? "text-emerald-400"
                            : "text-amber-300"
                    }`}
                  >
                    {isCancelled || isNoShow
                      ? isPaidServer
                        ? isRefunded
                          ? "Dana telah dikembalikan"
                          : "Menunggu pengembalian dana"
                        : "Dibatalkan"
                      : isScheduleExpired
                        ? "Kedaluwarsa"
                        : paid
                          ? "✓ Pembayaran Lunas"
                          : "Belum bayar"}
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    {paid ? `${paidAt} WIB` : fmtTime(startDate) + " WIB"}
                  </span>
                </div>
                <h1 className="font-display mt-3 text-2xl text-white">
                  Struk Resmi Booking Rental.in
                </h1>
                <p className="mt-0.5 font-mono text-xs text-slate-400">
                  Order ID: <span className="text-slate-200">{orderId}</span>
                </p>
                <div className="mt-4 h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
              </div>

              {/* Receipt Details Table */}
              <div className="space-y-4 px-6 pt-1 pb-6 text-sm">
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
                    <p className="text-slate-400">Jam &amp; Durasi</p>
                    <p className="mt-0.5 font-mono font-bold text-white">
                      {fmtTime(startDate)}–{fmtTime(endDate)} WIB
                    </p>
                    <p className="text-[11px] text-[#38BDF8]">
                      {matchedPackage
                        ? `Paket ${matchedPackage.name} · ${formatDurationId(durationMinutes)}`
                        : formatDurationId(durationMinutes)}
                    </p>
                  </div>

                  <div className="col-span-2">
                    <p className="text-slate-400">Tanggal</p>
                    <p className="mt-0.5 font-semibold text-slate-200">{fmtDate}</p>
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
                    <span className="font-bold text-white">{selectedMethod.name}</span>
                  </div>
                </div>

                {/* Rincian Biaya */}
                <div className="h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
                <div className="space-y-1.5 pt-1 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>
                      {matchedPackage
                        ? `Paket ${matchedPackage.name} (${formatDurationId(durationMinutes)})`
                        : `Tarif (${formatRupiah(station?.price_per_hour ?? 10000)}/jam × ${formatDurationId(durationMinutes)})`}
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
                    <span>{paid ? "Total Dibayar" : "Total Tagihan"}</span>
                    <span className={`font-mono ${paid ? "text-[#38BDF8]" : "text-rose-400"}`}>
                      {formatRupiah(totalPrice)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default function BookingTicketPage() {
  return (
    <Suspense fallback={<BookingReceiptSkeleton />}>
      <BookingTicketContent />
    </Suspense>
  );
}
