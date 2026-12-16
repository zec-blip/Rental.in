"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AuthModal } from "@/components/auth/AuthModal";
import { KOSI_AVATARS } from "@/data/seed";
import { Kosi } from "@/components/ui/Kosi";
import { useVenue } from "@/lib/realtime/VenueProvider";

const REACTIONS = ["🔥 Gas!", "🎮 OTW", "🍕 Beli snack", "✌️ Siap"];

function LobbyRoomContent() {
  const params = useParams<{ kode: string }>();
  const router = useRouter();
  const code = (params.kode ?? "").toUpperCase();

  const {
    isDemoLocal,
    lobbies,
    games,
    currentUser,
    toggleLobbyReady,
    lockLobby,
    simulateBotJoinLobby,
    joinLobby,
  } = useVenue();

  const lobby = lobbies.find((l) => l.code === code);
  const [copied, setCopied] = useState(false);
  const [reactionBanner, setReactionBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  if (!lobby) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-4">
        <Kosi size={84} mood="dazed" className="mx-auto" />
        <h1 className="font-display text-3xl">Lobi Tidak Ditemukan</h1>
        <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
          Kode lobi <strong className="font-mono-num">{code}</strong> sudah
          bubar atau salah ketik.
        </p>
        <Link
          href="/lobi/baru"
          className="sticker-btn inline-block rounded-2xl px-5 py-3 text-sm font-bold text-white"
          style={{ backgroundColor: "var(--tomat)" }}
        >
          Buat Lobi Baru
        </Link>
      </div>
    );
  }

  const game = games.find((g) => g.id === lobby.game_id);
  const isMember = lobby.members.some((m) => m.user_id === currentUser.id);
  const myMember = lobby.members.find((m) => m.user_id === currentUser.id);
  const readyCount = lobby.members.filter((m) => m.is_ready).length;
  const quorumMet = readyCount >= lobby.quorum;
  const progressPct = Math.min(100, Math.round((readyCount / lobby.quorum) * 100));

  const handleCopy = () => {
    const shareUrl = `${window.location.origin}/lobi/${lobby.code}`;
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLock = async () => {
    if (busyAction) return;
    setErrorMsg(null);
    setBusyAction(true);
    try {
      const res = await lockLobby(lobby.code);
      if (!res.ok || !res.bookingCode) {
        setErrorMsg(res.error ?? "Gagal mengunci meja.");
        return;
      }
      router.push(`/booking/${res.bookingCode}`);
    } finally {
      setBusyAction(false);
    }
  };

  const needsGuestIdentity =
    !isDemoLocal &&
    currentUser.provider !== "email" &&
    (!currentUser.phone || currentUser.nickname === "Pemain Tamu");

  const handleJoinThisLobby = async (identity?: {
    nickname: string;
    phone: string;
  }) => {
    if (!identity && needsGuestIdentity) {
      setShowAuthModal(true);
      return;
    }
    if (busyAction) return;
    setErrorMsg(null);
    setBusyAction(true);
    try {
      const res = await joinLobby(
        lobby.code,
        identity?.nickname ?? currentUser.nickname,
        currentUser.avatar
      );
      if (!res.ok) {
        setErrorMsg(res.error ?? "Gagal gabung lobi.");
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleReady = async () => {
    if (busyAction) return;
    setErrorMsg(null);
    setBusyAction(true);
    try {
      const res = await toggleLobbyReady(lobby.code);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Gagal mengubah status siap.");
      }
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header Card */}
      <div className="sticker-box rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="font-mono-num sticker-box-sm rounded-full px-3 py-0.5 text-xs font-bold"
                style={{ backgroundColor: "var(--kuning)", color: "#1D1A2F" }}
              >
                KODE: {lobby.code}
              </span>
              <span
                className="rounded-full border-2 px-2.5 py-0.5 text-[11px] font-bold uppercase"
                style={{ borderColor: "var(--border-ink)" }}
              >
                {lobby.status === "locked" ? "Meja Terkunci" : "Menunggu Siap"}
              </span>
            </div>
            <h1 className="font-display mt-2 text-2xl sm:text-3xl">
              {game?.title ?? "Mabar Bareng"}
            </h1>
            <p className="text-xs font-semibold" style={{ color: "var(--ink-muted)" }}>
              Durasi {lobby.duration_h} jam · Target kuorum {lobby.quorum} orang
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="sticker-btn rounded-xl px-4 py-2 text-xs font-bold"
              style={{ backgroundColor: "var(--paper)" }}
            >
              {copied ? "Link Disalin!" : "Salin Link Ajak"}
            </button>
            {isDemoLocal && lobby.status === "open" && (
              <button
                type="button"
                onClick={() => simulateBotJoinLobby(lobby.code)}
                className="sticker-btn rounded-xl px-4 py-2 text-xs font-bold"
                style={{ backgroundColor: "var(--permen)", color: "#1D1A2F" }}
              >
                + Tambah Teman (Demo)
              </button>
            )}
          </div>
        </div>

        {/* Quorum Progress Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Progres Kuorum</span>
            <span className="font-mono-num">
              {readyCount} dari {lobby.quorum} siap
            </span>
          </div>
          <div
            className="mt-2 h-4 w-full overflow-hidden rounded-full border-2"
            style={{
              borderColor: "var(--border-ink)",
              backgroundColor: "var(--paper)",
            }}
          >
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                backgroundColor: quorumMet ? "var(--tosca)" : "var(--kuning)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Members List (Inspired by G Play Online Friends Panel) */}
      <div className="sticker-box rounded-3xl p-5">
        <h2 className="font-display text-xl">
          Pemain di Lobi ({lobby.members.length}/8)
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {lobby.members.map((m) => {
            const av =
              KOSI_AVATARS.find((a) => a.id === m.avatar) ?? KOSI_AVATARS[0];
            return (
              <div
                key={m.user_id}
                className="animate-enter flex items-center justify-between rounded-2xl border-2 p-3"
                style={{
                  borderColor: "var(--border-ink)",
                  backgroundColor: "var(--paper)",
                }}
              >
                <div className="flex items-center gap-3">
                  <Kosi
                    size={40}
                    bg={av.bg}
                    eyeColor={av.eye}
                    mood={m.is_ready ? "excited" : "happy"}
                  />
                  <div>
                    <p className="text-sm font-bold">
                      {m.nickname}
                      {m.user_id === lobby.host_id && (
                        <span className="ml-1.5 text-[10px] uppercase opacity-70">
                          (Host)
                        </span>
                      )}
                    </p>
                    <p className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
                      Online di lobi
                    </p>
                  </div>
                </div>

                <span
                  className="sticker-box-sm rounded-full px-3 py-1 text-[11px] font-bold"
                  style={{
                    backgroundColor: m.is_ready
                      ? "var(--tosca)"
                      : "var(--abu-hangus)",
                    color: "#1D1A2F",
                  }}
                >
                  {m.is_ready ? "Siap ✓" : "Belum"}
                </span>
              </div>
            );
          })}
        </div>

        {/* Quick Reactions */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t-2 pt-4" style={{ borderColor: "var(--border-ink)" }}>
          <span className="text-xs font-bold" style={{ color: "var(--ink-muted)" }}>
            Reaksi cepat:
          </span>
          {REACTIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setReactionBanner(`${currentUser.nickname}: ${r}`);
                setTimeout(() => setReactionBanner(null), 2500);
              }}
              className="sticker-btn rounded-full px-3 py-1 text-xs font-bold"
              style={{ backgroundColor: "var(--paper)" }}
            >
              {r}
            </button>
          ))}
          {reactionBanner && (
            <span
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={{ backgroundColor: "var(--kuning)", color: "#1D1A2F" }}
            >
              {reactionBanner}
            </span>
          )}
        </div>
      </div>

      {errorMsg && (
        <p
          className="sticker-box rounded-2xl p-3 text-xs font-bold text-white"
          style={{ backgroundColor: "var(--tomat)" }}
        >
          {errorMsg}
        </p>
      )}

      {/* Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row">
        {!isMember ? (
          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleJoinThisLobby()}
            className="sticker-btn flex-1 rounded-2xl py-3.5 text-sm font-bold disabled:opacity-60"
            style={{ backgroundColor: "var(--kuning)", color: "#1D1A2F" }}
          >
            {busyAction ? "Bergabung..." : "Gabung ke Lobi Ini"}
          </button>
        ) : lobby.status === "locked" && lobby.booking_code ? (
          <Link
            href={`/booking/${lobby.booking_code}`}
            className="sticker-btn flex-1 rounded-2xl py-3.5 text-center text-sm font-bold text-white"
            style={{ backgroundColor: "var(--tosca)", color: "#1D1A2F" }}
          >
            Buka Tiket Kelompok ({lobby.booking_code}) →
          </Link>
        ) : (
          <>
            <button
              type="button"
              disabled={busyAction}
              onClick={handleToggleReady}
              className="sticker-btn flex-1 rounded-2xl py-3.5 text-sm font-bold disabled:opacity-60"
              style={{
                backgroundColor: myMember?.is_ready
                  ? "var(--abu-hangus)"
                  : "var(--tosca)",
                color: "#1D1A2F",
              }}
            >
              {myMember?.is_ready ? "Batalkan Siap" : "Saya Siap Main ✓"}
            </button>

            <button
              type="button"
              disabled={!quorumMet || busyAction}
              onClick={handleLock}
              className="sticker-btn flex-1 rounded-2xl py-3.5 text-sm font-bold text-white disabled:opacity-45"
              style={{ backgroundColor: "var(--tomat)" }}
            >
              {busyAction
                ? "Mengunci Meja..."
                : quorumMet
                  ? "Kunci Meja Terbaik Sekarang →"
                  : `Butuh ${lobby.quorum - readyCount} Pemain Siap Lagi`}
            </button>
          </>
        )}
      </div>

      <AuthModal
        open={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        subtitle="Isi nama panggilan dan nomor WhatsApp aktif untuk bergabung ke lobi."
        submitLabel="Simpan & Gabung Lobi →"
        onSuccess={(identity) => {
          setShowAuthModal(false);
          void handleJoinThisLobby(identity);
        }}
      />
    </div>
  );
}

export default function LobbyRoomPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Memuat lobi...</div>}>
      <LobbyRoomContent />
    </Suspense>
  );
}
