"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  INITIAL_QUEUE,
  SEED_GAMES,
  SEED_STATIONS,
  STATION_GAME_MAP,
  buildInitialBookings,
  buildInitialLobbies,
  buildInitialSessions,
} from "@/data/seed";
import { generateShortCode } from "@/lib/domain/codes";
import { computeStationStatus } from "@/lib/domain/stationStatus";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import type {
  Game,
  Lobby,
  QueueEntry,
  Station,
  StationBookingSlot,
  StationComputedState,
  StationHold,
  StationSession,
  StationType,
} from "@/types/rentalin";

interface LocalUser {
  id: string;
  nickname: string;
  email?: string;
  provider?: "email" | "google";
  avatar: string;
  isGuest: boolean;
}

interface VenueContextValue {
  nowMs: number;
  connected: boolean;
  isDemoLocal: boolean;
  demoExpoActive: boolean;
  stations: Station[];
  games: Game[];
  sessions: StationSession[];
  holds: StationHold[];
  bookings: StationBookingSlot[];
  queue: QueueEntry[];
  lobbies: Lobby[];
  currentUser: LocalUser;
  getComputedStates: (
    slotStartMs?: number,
    slotEndMs?: number
  ) => StationComputedState[];
  setCurrentUserProfile: (nickname: string, avatar: string) => void;
  loginDemo: (input: {
    nickname?: string;
    email: string;
    provider: "email" | "google";
  }) => void;
  logoutDemo: () => void;
  createBooking: (input: {
    stationId: string;
    startMs: number;
    hours: number;
    endMs?: number;
    gameId?: string | null;
    partySize: number;
  }) => { ok: boolean; booking?: StationBookingSlot; error?: string };
  joinQueue: (input: {
    stationType: StationType;
    gameId?: string | null;
    partySize: number;
    nickname?: string;
  }) => QueueEntry;
  createLobby: (input: {
    gameId: string;
    wantedStartMs: number;
    durationH: number;
    quorum: number;
    nickname: string;
    avatar: string;
  }) => Lobby;
  joinLobby: (
    code: string,
    nickname: string,
    avatar: string
  ) => { ok: boolean; lobby?: Lobby; error?: string };
  toggleLobbyReady: (code: string) => void;
  lockLobby: (code: string) => {
    ok: boolean;
    bookingCode?: string;
    stationName?: string;
    error?: string;
  };
  simulateBotJoinLobby: (code: string) => void;
  startSession: (stationId: string, minutes: number) => void;
  extendSession: (stationId: string, minutes: number) => void;
  closeSession: (stationId: string) => void;
  toggleStationActive: (stationId: string) => void;
  toggleDemoExpo: () => void;
  resetDemoData: () => void;
}

const VenueContext = createContext<VenueContextValue | null>(null);

const STATIC_FALLBACK_NOW = Date.UTC(2026, 11, 15, 16, 0, 0);

export function VenueProvider({ children }: { children: ReactNode }) {
  const [nowMs, setNowMs] = useState<number>(STATIC_FALLBACK_NOW);
  const [connected, setConnected] = useState<boolean>(true);
  const isDemoLocal = !isSupabaseConfigured();

  const [stations, setStations] = useState<Station[]>(SEED_STATIONS);
  const [games] = useState<Game[]>(SEED_GAMES);
  const [sessions, setSessions] = useState<StationSession[]>(() =>
    buildInitialSessions(STATIC_FALLBACK_NOW)
  );
  const [holds, setHolds] = useState<StationHold[]>([]);
  const [bookings, setBookings] = useState<StationBookingSlot[]>(() =>
    buildInitialBookings(STATIC_FALLBACK_NOW)
  );
  const [queue, setQueue] = useState<QueueEntry[]>(INITIAL_QUEUE);
  const [lobbies, setLobbies] = useState<Lobby[]>(() =>
    buildInitialLobbies(STATIC_FALLBACK_NOW)
  );
  const [demoExpoActive, setDemoExpoActive] = useState<boolean>(false);

  const [currentUser, setCurrentUser] = useState<LocalUser>({
    id: "usr-guest-local",
    nickname: "Pemain Tamu",
    avatar: "kosi-1",
    isGuest: true,
  });

  // Load saved guest profile & seed live clock on mount
  useEffect(() => {
    const t = Date.now();
    queueMicrotask(() => {
      setNowMs(t);
      setSessions(buildInitialSessions(t));
      setBookings(buildInitialBookings(t));
      setLobbies(buildInitialLobbies(t));
      const saved = window.localStorage.getItem("rentalin-guest");
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as LocalUser;
          if (parsed.id && parsed.nickname) {
            setCurrentUser(parsed);
          }
        } catch {
          // ignore invalid json
        }
      }
    });
  }, []);

  // Single global 1-second timer, paused when tab is hidden
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") {
        setNowMs(Date.now());
      }
    };
    const interval = setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === "visible") {
        setNowMs(Date.now());
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Optional Supabase single venue:main channel when configured
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("venue:main")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sessions" },
        () => {
          // Hook for live Supabase sync when keys are provided
          setNowMs(Date.now());
        }
      )
      .subscribe((status) => {
        setConnected(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Cross-tab BroadcastChannel sync for local multi-tab / multi-HP demo
  const bcRef = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const bc = new BroadcastChannel("rentalin-venue-sync");
    bcRef.current = bc;
    bc.onmessage = (ev) => {
      const payload = ev.data;
      if (!payload || typeof payload !== "object") return;
      if (payload.sessions) setSessions(payload.sessions);
      if (payload.holds) setHolds(payload.holds);
      if (payload.bookings) setBookings(payload.bookings);
      if (payload.lobbies) setLobbies(payload.lobbies);
      if (payload.stations) setStations(payload.stations);
    };
    return () => {
      bc.close();
      bcRef.current = null;
    };
  }, []);

  const broadcastState = useCallback(
    (partial: Record<string, unknown>) => {
      bcRef.current?.postMessage(partial);
    },
    []
  );

  // Expo Demo Mode simulation
  useEffect(() => {
    if (!demoExpoActive) return;
    const timer = setInterval(() => {
      const t = Date.now();
      setSessions((prev) => {
        const next = prev.map((s) => ({ ...s }));
        const targetIdx = Math.floor(Math.random() * next.length);
        if (next[targetIdx]) {
          next[targetIdx].ends_at = new Date(
            t + (Math.random() > 0.4 ? 45 : 7) * 60000
          ).toISOString();
        }
        return next;
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [demoExpoActive]);

  const getComputedStates = useCallback(
    (slotStartMs?: number, slotEndMs?: number): StationComputedState[] => {
      const start = slotStartMs ?? nowMs;
      const end = slotEndMs ?? nowMs + 60 * 60 * 1000;
      return stations.map((station) => {
        const activeSession =
          sessions.find(
            (s) => s.station_id === station.id && !s.closed_at
          ) ?? null;
        const activeHold =
          holds.find(
            (h) =>
              h.station_id === station.id &&
              !h.claimed &&
              Date.parse(h.expires_at) > nowMs
          ) ?? null;

        const { status, remainingMs } = computeStationStatus({
          station,
          session: activeSession,
          hold: activeHold,
          bookings,
          slotStartMs: start,
          slotEndMs: end,
          nowMs,
        });

        return {
          station,
          status,
          remainingMs,
          session: activeSession,
          hold: activeHold,
        };
      });
    },
    [stations, sessions, holds, bookings, nowMs]
  );

  const setCurrentUserProfile = useCallback(
    (nickname: string, avatar: string) => {
      const cleanName = nickname.trim().slice(0, 16) || "Pemain Tamu";
      setCurrentUser((prev) => {
        const next = { ...prev, nickname: cleanName, avatar };
        window.localStorage.setItem("rentalin-guest", JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const loginDemo = useCallback(
    (input: { nickname?: string; email: string; provider: "email" | "google" }) => {
      const cleanName =
        input.nickname?.trim().slice(0, 20) ||
        input.email.split("@")[0]?.slice(0, 16) ||
        "Pemain";
      setCurrentUser((prev) => {
        const next: LocalUser = {
          ...prev,
          id: `usr-${input.provider}-${Date.now()}`,
          nickname: cleanName,
          email: input.email.trim(),
          provider: input.provider,
          isGuest: false,
        };
        window.localStorage.setItem("rentalin-guest", JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const logoutDemo = useCallback(() => {
    const next: LocalUser = {
      id: "usr-guest-local",
      nickname: "Pemain Tamu",
      avatar: "kosi-1",
      isGuest: true,
    };
    setCurrentUser(next);
    window.localStorage.setItem("rentalin-guest", JSON.stringify(next));
  }, []);

  const createBooking = useCallback(
    (input: {
      stationId: string;
      startMs: number;
      hours: number;
      endMs?: number;
      gameId?: string | null;
      partySize: number;
    }) => {
      const station = stations.find((s) => s.id === input.stationId);
      if (!station || !station.is_active) {
        return { ok: false, error: "Meja sedang dalam perawatan." };
      }

      const endMs = input.endMs ?? input.startMs + input.hours * 3600000;
      const overlap = bookings.some((b) => {
        if (b.station_id !== input.stationId) return false;
        if (b.status !== "confirmed" && b.status !== "checked_in") return false;
        return (
          Date.parse(b.start_at) < endMs && Date.parse(b.end_at) > input.startMs
        );
      });

      if (overlap) {
        return {
          ok: false,
          error: "Yah, baru saja diambil orang di jam tersebut.",
        };
      }

      const newBooking: StationBookingSlot = {
        id: `bk-${Date.now()}`,
        code: generateShortCode(6),
        station_id: input.stationId,
        game_id: input.gameId ?? null,
        start_at: new Date(input.startMs).toISOString(),
        end_at: new Date(endMs).toISOString(),
        party_size: input.partySize,
        status: "confirmed",
      };

      const nextBookings = [...bookings, newBooking];
      setBookings(nextBookings);
      broadcastState({ bookings: nextBookings });

      // If booking starts within 10 minutes, also mark station session for live view
      if (input.startMs <= Date.now() + 10 * 60000) {
        const newSes: StationSession = {
          id: `ses-${Date.now()}`,
          station_id: input.stationId,
          booking_id: newBooking.id,
          started_at: newBooking.start_at,
          ends_at: newBooking.end_at,
        };
        const nextSessions = [
          ...sessions.filter((s) => s.station_id !== input.stationId),
          newSes,
        ];
        setSessions(nextSessions);
        broadcastState({ sessions: nextSessions });
      }

      return { ok: true, booking: newBooking };
    },
    [stations, bookings, sessions, broadcastState]
  );

  const joinQueue = useCallback(
    (input: {
      stationType: StationType;
      gameId?: string | null;
      partySize: number;
      nickname?: string;
    }) => {
      const entry: QueueEntry = {
        id: `q-${Date.now()}`,
        nickname: input.nickname || currentUser.nickname,
        station_type: input.stationType,
        game_id: input.gameId ?? null,
        party_size: input.partySize,
        status: "waiting",
        created_at: new Date().toISOString(),
      };
      setQueue((prev) => [...prev, entry]);
      return entry;
    },
    [currentUser.nickname]
  );

  const createLobby = useCallback(
    (input: {
      gameId: string;
      wantedStartMs: number;
      durationH: number;
      quorum: number;
      nickname: string;
      avatar: string;
    }) => {
      const code = generateShortCode(6);
      const now = Date.now();
      const newLobby: Lobby = {
        id: `lob-${now}`,
        code,
        host_id: currentUser.id,
        game_id: input.gameId,
        wanted_start: new Date(input.wantedStartMs).toISOString(),
        duration_h: input.durationH,
        quorum: input.quorum,
        status: "open",
        expires_at: new Date(now + 2 * 3600000).toISOString(),
        members: [
          {
            user_id: currentUser.id,
            nickname: input.nickname.trim().slice(0, 16) || "Host",
            avatar: input.avatar,
            is_ready: true,
            joined_at: new Date(now).toISOString(),
          },
        ],
      };

      const nextLobbies = [...lobbies, newLobby];
      setLobbies(nextLobbies);
      broadcastState({ lobbies: nextLobbies });
      return newLobby;
    },
    [currentUser.id, lobbies, broadcastState]
  );

  const joinLobby = useCallback(
    (code: string, nickname: string, avatar: string) => {
      const cleanCode = code.trim().toUpperCase();
      const target = lobbies.find((l) => l.code === cleanCode);
      if (!target) {
        return { ok: false, error: "Kode lobi tidak ditemukan." };
      }
      if (target.status !== "open") {
        return { ok: false, error: "Lobi ini sudah terkunci atau bubar." };
      }
      if (
        target.members.length >= 8 &&
        !target.members.some((m) => m.user_id === currentUser.id)
      ) {
        return { ok: false, error: "Yah, lobi sudah penuh maksimal 8 pemain." };
      }

      const cleanNick = nickname.trim().slice(0, 16) || "Pemain";
      const updated: Lobby = {
        ...target,
        members: target.members.some((m) => m.user_id === currentUser.id)
          ? target.members.map((m) =>
              m.user_id === currentUser.id
                ? { ...m, nickname: cleanNick, avatar }
                : m
            )
          : [
              ...target.members,
              {
                user_id: currentUser.id,
                nickname: cleanNick,
                avatar,
                is_ready: false,
                joined_at: new Date().toISOString(),
              },
            ],
      };

      const nextLobbies = lobbies.map((l) =>
        l.code === cleanCode ? updated : l
      );
      setLobbies(nextLobbies);
      broadcastState({ lobbies: nextLobbies });
      return { ok: true, lobby: updated };
    },
    [lobbies, currentUser.id, broadcastState]
  );

  const toggleLobbyReady = useCallback(
    (code: string) => {
      const cleanCode = code.trim().toUpperCase();
      const nextLobbies = lobbies.map((l) => {
        if (l.code !== cleanCode) return l;
        return {
          ...l,
          members: l.members.map((m) =>
            m.user_id === currentUser.id ? { ...m, is_ready: !m.is_ready } : m
          ),
        };
      });
      setLobbies(nextLobbies);
      broadcastState({ lobbies: nextLobbies });
    },
    [lobbies, currentUser.id, broadcastState]
  );

  const simulateBotJoinLobby = useCallback(
    (code: string) => {
      const names = ["Bima", "Salsa", "Dika", "Nadia", "Reza"];
      const cleanCode = code.trim().toUpperCase();
      const nextLobbies = lobbies.map((l) => {
        if (l.code !== cleanCode || l.members.length >= 8) return l;
        const botIdx = l.members.length;
        const botName = names[botIdx % names.length];
        return {
          ...l,
          members: [
            ...l.members,
            {
              user_id: `bot-${Date.now()}`,
              nickname: botName,
              avatar: `kosi-${(botIdx % 8) + 1}`,
              is_ready: true,
              joined_at: new Date().toISOString(),
            },
          ],
        };
      });
      setLobbies(nextLobbies);
      broadcastState({ lobbies: nextLobbies });
    },
    [lobbies, broadcastState]
  );

  const lockLobby = useCallback(
    (code: string) => {
      const cleanCode = code.trim().toUpperCase();
      const target = lobbies.find((l) => l.code === cleanCode);
      if (!target) return { ok: false, error: "Lobi tidak ditemukan." };

      const readyCount = target.members.filter((m) => m.is_ready).length;
      if (readyCount < target.quorum) {
        return { ok: false, error: "Kuorum siap belum terpenuhi." };
      }

      const startMs = Date.parse(target.wanted_start);
      const endMs = startMs + target.duration_h * 3600000;

      // Find best available station matching game & capacity
      const matchingStations = stations
        .filter((s) => {
          if (!s.is_active || s.capacity < readyCount) return false;
          const gameIds = STATION_GAME_MAP[s.id] ?? [];
          if (target.game_id && !gameIds.includes(target.game_id)) return false;
          const hasBusy = bookings.some(
            (b) =>
              b.station_id === s.id &&
              (b.status === "confirmed" || b.status === "checked_in") &&
              Date.parse(b.start_at) < endMs &&
              Date.parse(b.end_at) > startMs
          );
          return !hasBusy;
        })
        .sort((a, b) => a.price_per_hour - b.price_per_hour);

      const picked = matchingStations[0] ?? stations.find((s) => s.is_active);
      if (!picked) {
        return {
          ok: false,
          error: "Belum ada meja kosong untuk jam tersebut.",
        };
      }

      const res = createBooking({
        stationId: picked.id,
        startMs,
        hours: target.duration_h,
        gameId: target.game_id,
        partySize: readyCount,
      });

      if (!res.ok || !res.booking) {
        return { ok: false, error: res.error };
      }

      const nextLobbies = lobbies.map((l) =>
        l.code === cleanCode
          ? {
              ...l,
              status: "locked" as const,
              booking_code: res.booking!.code,
              station_name: picked.name,
            }
          : l
      );
      setLobbies(nextLobbies);
      broadcastState({ lobbies: nextLobbies });

      return {
        ok: true,
        bookingCode: res.booking.code,
        stationName: picked.name,
      };
    },
    [lobbies, stations, bookings, createBooking, broadcastState]
  );

  const startSession = useCallback(
    (stationId: string, minutes: number) => {
      const now = Date.now();
      const newSes: StationSession = {
        id: `ses-${now}`,
        station_id: stationId,
        started_at: new Date(now).toISOString(),
        ends_at: new Date(now + minutes * 60000).toISOString(),
      };
      const next = [
        ...sessions.filter((s) => s.station_id !== stationId),
        newSes,
      ];
      setSessions(next);
      broadcastState({ sessions: next });
    },
    [sessions, broadcastState]
  );

  const extendSession = useCallback(
    (stationId: string, minutes: number) => {
      const next = sessions.map((s) => {
        if (s.station_id !== stationId || s.closed_at) return s;
        const curEnd = Date.parse(s.ends_at);
        return {
          ...s,
          ends_at: new Date(curEnd + minutes * 60000).toISOString(),
        };
      });
      setSessions(next);
      broadcastState({ sessions: next });
    },
    [sessions, broadcastState]
  );

  const closeSession = useCallback(
    (stationId: string) => {
      const next = sessions.filter((s) => s.station_id !== stationId);
      setSessions(next);
      broadcastState({ sessions: next });

      // Promote top waiting queue entry to a 5-min hold
      const station = stations.find((s) => s.id === stationId);
      if (station) {
        const waiting = queue.find(
          (q) => q.status === "waiting" && q.station_type === station.type
        );
        if (waiting) {
          setQueue((prev) =>
            prev.map((q) =>
              q.id === waiting.id ? { ...q, status: "called" } : q
            )
          );
          const newHold: StationHold = {
            id: `hold-${Date.now()}`,
            station_id: stationId,
            user_id: waiting.nickname,
            expires_at: new Date(Date.now() + 5 * 60000).toISOString(),
            claimed: false,
          };
          const nextHolds = [...holds, newHold];
          setHolds(nextHolds);
          broadcastState({ holds: nextHolds });
        }
      }
    },
    [sessions, stations, queue, holds, broadcastState]
  );

  const toggleStationActive = useCallback(
    (stationId: string) => {
      const next = stations.map((s) =>
        s.id === stationId ? { ...s, is_active: !s.is_active } : s
      );
      setStations(next);
      broadcastState({ stations: next });
    },
    [stations, broadcastState]
  );

  const toggleDemoExpo = useCallback(() => {
    setDemoExpoActive((prev) => !prev);
  }, []);

  const resetDemoData = useCallback(() => {
    const t = Date.now();
    setStations(SEED_STATIONS);
    const nextSes = buildInitialSessions(t);
    const nextBk = buildInitialBookings(t);
    const nextLob = buildInitialLobbies(t);
    setSessions(nextSes);
    setHolds([]);
    setBookings(nextBk);
    setQueue(INITIAL_QUEUE);
    setLobbies(nextLob);
    setDemoExpoActive(false);
    broadcastState({
      stations: SEED_STATIONS,
      sessions: nextSes,
      holds: [],
      bookings: nextBk,
      lobbies: nextLob,
    });
  }, [broadcastState]);

  const value = useMemo<VenueContextValue>(
    () => ({
      nowMs,
      connected,
      isDemoLocal,
      demoExpoActive,
      stations,
      games,
      sessions,
      holds,
      bookings,
      queue,
      lobbies,
      currentUser,
      getComputedStates,
      setCurrentUserProfile,
      loginDemo,
      logoutDemo,
      createBooking,
      joinQueue,
      createLobby,
      joinLobby,
      toggleLobbyReady,
      lockLobby,
      simulateBotJoinLobby,
      startSession,
      extendSession,
      closeSession,
      toggleStationActive,
      toggleDemoExpo,
      resetDemoData,
    }),
    [
      nowMs,
      connected,
      isDemoLocal,
      demoExpoActive,
      stations,
      games,
      sessions,
      holds,
      bookings,
      queue,
      lobbies,
      currentUser,
      getComputedStates,
      setCurrentUserProfile,
      loginDemo,
      logoutDemo,
      createBooking,
      joinQueue,
      createLobby,
      joinLobby,
      toggleLobbyReady,
      lockLobby,
      simulateBotJoinLobby,
      startSession,
      extendSession,
      closeSession,
      toggleStationActive,
      toggleDemoExpo,
      resetDemoData,
    ]
  );

  return (
    <VenueContext.Provider value={value}>{children}</VenueContext.Provider>
  );
}

export function useVenue() {
  const ctx = useContext(VenueContext);
  if (!ctx) throw new Error("useVenue must be used inside VenueProvider");
  return ctx;
}

export function useVenueConnection() {
  const ctx = useContext(VenueContext);
  return {
    connected: ctx?.connected ?? true,
    isDemoLocal: ctx?.isDemoLocal ?? true,
  };
}
