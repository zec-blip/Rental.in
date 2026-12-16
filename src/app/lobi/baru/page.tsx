"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthModal } from "@/components/auth/AuthModal";
import { KOSI_AVATARS } from "@/data/seed";
import { Kosi } from "@/components/ui/Kosi";
import { useVenue } from "@/lib/realtime/VenueProvider";

function CreateLobbyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const gameSlug = searchParams.get("game");

  const {
    isDemoLocal,
    games,
    currentUser,
    createLobby,
    joinLobby,
    setCurrentUserProfile,
  } = useVenue();

  const defaultGame =
    games.find((g) => g.slug === gameSlug)?.id ?? games[0]?.id ?? "";

  const [gameId, setGameId] = useState(defaultGame);
  const [quorum, setQuorum] = useState(4);
  const [durationH, setDurationH] = useState(2);
  const [offsetMin, setOffsetMin] = useState(30);
  const [nickname, setNickname] = useState(currentUser.nickname);
  const [avatar, setAvatar] = useState(currentUser.avatar);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    { type: "create" } | { type: "join"; code: string } | null
  >(null);

  const runCreate = async (identity?: { nickname: string; phone: string }) => {
    if (submitting) return;
    setJoinError(null);
    setSubmitting(true);
    try {
      const nick = identity?.nickname ?? nickname;
      await setCurrentUserProfile(nick, avatar, identity?.phone);
      const res = await createLobby({
        gameId,
        wantedStartMs: Date.now() + offsetMin * 60000,
        durationH,
        quorum,
        nickname: nick,
        avatar,
      });
      if (!res.ok || !res.lobby) {
        setJoinError(res.error ?? "Gagal membuat lobi.");
        return;
      }
      router.push(`/lobi/${res.lobby.code}`);
    } finally {
      setSubmitting(false);
    }
  };

  const runJoin = async (
    codeToJoin: string,
    identity?: { nickname: string; phone: string }
  ) => {
    if (submitting) return;
    setJoinError(null);
    setSubmitting(true);
    try {
      const nick = identity?.nickname ?? nickname;
      await setCurrentUserProfile(nick, avatar, identity?.phone);
      const res = await joinLobby(codeToJoin, nick, avatar);
      if (!res.ok || !res.lobby) {
        setJoinError(res.error ?? "Gagal gabung lobi.");
        return;
      }
      router.push(`/lobi/${res.lobby.code}`);
    } finally {
      setSubmitting(false);
    }
  };

  const needsGuestIdentity =
    !isDemoLocal &&
    currentUser.provider !== "email" &&
    (!currentUser.phone || currentUser.nickname === "Pemain Tamu");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (needsGuestIdentity) {
      setPendingAction({ type: "create" });
      setShowAuthModal(true);
      return;
    }
    void runCreate();
  };

  const handleJoin = (codeToJoin: string) => {
    if (needsGuestIdentity) {
      setPendingAction({ type: "join", code: codeToJoin });
      setShowAuthModal(true);
      return;
    }
    void runJoin(codeToJoin);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">Lobi Main Mabar</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          Kumpulkan teman dalam satu link. Begitu kuorum siap, meja langsung
          dikunci otomatis.
        </p>
      </div>

      {/* Quick Join Existing Code */}
      <div className="sticker-box rounded-3xl p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl">Sudah Punya Kode Lobi?</h2>
            <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
              Masukkan 6 huruf kode dari temanmu atau coba lobi demo{" "}
              <strong className="font-mono-num">MABAR4</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Kode 6 huruf"
              className="font-mono-num w-36 rounded-xl border-2 px-3 py-2 text-sm font-bold uppercase outline-none"
              style={{
                backgroundColor: "var(--paper)",
                borderColor: "var(--border-ink)",
              }}
            />
            <button
              type="button"
              onClick={() => handleJoin(joinCode)}
              className="sticker-btn rounded-xl px-4 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: "var(--biru-tinta)" }}
            >
              Gabung
            </button>
            <button
              type="button"
              onClick={() => handleJoin("MABAR4")}
              className="sticker-btn rounded-xl px-4 py-2 text-xs font-bold"
              style={{ backgroundColor: "var(--kuning)", color: "#1D1A2F" }}
            >
              Coba Lobi MABAR4
            </button>
          </div>
        </div>
        {joinError && (
          <p className="mt-2 text-xs font-bold" style={{ color: "var(--tomat)" }}>
            {joinError}
          </p>
        )}
      </div>

      {/* Create New Lobby Form */}
      <form
        onSubmit={handleCreate}
        className="sticker-box space-y-5 rounded-3xl p-5 sm:p-6"
      >
        <h2 className="font-display text-2xl">Buat Lobi Baru</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="lobby-nick" className="text-xs font-bold">
              Nama Panggilanmu
            </label>
            <input
              id="lobby-nick"
              type="text"
              maxLength={16}
              required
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
            <label htmlFor="lobby-game" className="text-xs font-bold">
              Pilih Game
            </label>
            <select
              id="lobby-game"
              value={gameId}
              onChange={(e) => setGameId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border-2 px-3.5 py-2.5 text-sm font-semibold outline-none"
              style={{
                backgroundColor: "var(--paper)",
                borderColor: "var(--border-ink)",
              }}
            >
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} ({g.platform})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Avatar Picker */}
        <div>
          <span className="text-xs font-bold">Pilih Avatar Kosi</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {KOSI_AVATARS.map((av) => {
              const active = avatar === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatar(av.id)}
                  className="sticker-btn flex items-center gap-1.5 rounded-2xl px-2.5 py-1.5 text-xs font-bold"
                  style={{
                    backgroundColor: active
                      ? "var(--kuning)"
                      : "var(--paper)",
                    color: active ? "#1D1A2F" : "var(--ink)",
                  }}
                >
                  <Kosi size={28} bg={av.bg} eyeColor={av.eye} />
                  <span className="hidden sm:inline">{av.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="text-xs font-bold">Kuorum Minimal</label>
            <div className="mt-1.5 flex gap-1.5">
              {[2, 3, 4, 6].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuorum(q)}
                  className="sticker-btn flex-1 rounded-xl py-2 text-xs font-bold"
                  style={{
                    backgroundColor:
                      quorum === q ? "var(--kuning)" : "var(--paper)",
                    color: quorum === q ? "#1D1A2F" : "var(--ink)",
                  }}
                >
                  {q} org
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold">Mulai Jam</label>
            <div className="mt-1.5 flex gap-1.5">
              {[
                { min: 15, label: "+15m" },
                { min: 30, label: "+30m" },
                { min: 60, label: "+1j" },
              ].map((opt) => (
                <button
                  key={opt.min}
                  type="button"
                  onClick={() => setOffsetMin(opt.min)}
                  className="sticker-btn flex-1 rounded-xl py-2 text-xs font-bold"
                  style={{
                    backgroundColor:
                      offsetMin === opt.min ? "var(--kuning)" : "var(--paper)",
                    color: offsetMin === opt.min ? "#1D1A2F" : "var(--ink)",
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold">Durasi</label>
            <div className="mt-1.5 flex gap-1.5">
              {[1, 2, 3].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setDurationH(h)}
                  className="sticker-btn flex-1 rounded-xl py-2 text-xs font-bold"
                  style={{
                    backgroundColor:
                      durationH === h ? "var(--kuning)" : "var(--paper)",
                    color: durationH === h ? "#1D1A2F" : "var(--ink)",
                  }}
                >
                  {h} Jam
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="sticker-btn w-full rounded-2xl py-3.5 text-sm font-bold text-white disabled:opacity-60"
          style={{ backgroundColor: "var(--tomat)" }}
        >
          {submitting ? "Membuat Lobi..." : "Buat Lobi & Bagikan Link →"}
        </button>
      </form>

      <AuthModal
        open={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        subtitle="Isi nama panggilan dan nomor WhatsApp aktif untuk membuat atau bergabung di Lobi Main."
        submitLabel="Simpan & Lanjut ke Lobi →"
        onSuccess={(identity) => {
          setShowAuthModal(false);
          if (pendingAction?.type === "join") {
            void runJoin(pendingAction.code, identity);
          } else {
            void runCreate(identity);
          }
        }}
      />
    </div>
  );
}

export default function NewLobbyPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Memuat lobi...</div>}>
      <CreateLobbyForm />
    </Suspense>
  );
}
