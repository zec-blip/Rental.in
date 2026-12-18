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
import { validateIndonesianWhatsApp } from "@/lib/domain/whatsapp";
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
import { parsePgRange } from "@/lib/domain/pgRange";
import { computeStationStatus } from "@/lib/domain/stationStatus";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import type {
  Game,
  Lobby,
  LobbyMember,
  QueueEntry,
  Station,
  StationBookingSlot,
  StationComputedState,
  StationHold,
  StationSession,
  StationType,
} from "@/types/rentalin";

export interface LocalUser {
  id: string;
  nickname: string;
  phone?: string;
  email?: string;
  provider?: "guest" | "email";
  avatar: string;
  role?: "user" | "admin";
  isGuest: boolean;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface VenueContextValue {
  nowMs: number;
  connected: boolean;
  isDemoLocal: boolean;
  demoExpoActive: boolean;
  stations: Station[];
  games: Game[];
  stationGamesMap: Record<string, string[]>;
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
  refreshVenueData: () => Promise<void>;
  setCurrentUserProfile: (
    nickname: string,
    avatar: string,
    phone?: string
  ) => Promise<void>;
  loginAsGuest: (input: {
    nickname: string;
    phone: string;
  }) => Promise<ActionResult>;
  loginWithEmail: (input: {
    mode: "login" | "register";
    nickname?: string;
    email: string;
    password: string;
  }) => Promise<{
    ok: boolean;
    error?: string;
    needsEmailConfirmation?: boolean;
  }>;
  logout: () => Promise<void>;
  loginDemo: (input: {
    nickname?: string;
    phone?: string;
    email?: string;
    provider: "guest" | "email";
  }) => void;
  logoutDemo: () => void;
  createBooking: (input: {
    stationId: string;
    startMs: number;
    hours: number;
    endMs?: number;
    gameId?: string | null;
    partySize: number;
    customerName?: string;
    customerPhone?: string;
  }) => Promise<{ ok: boolean; booking?: StationBookingSlot; error?: string }>;
  markLocalBookingPaid: (code: string, methodId: string, orderId: string, paidAt: string) => void;
  joinQueue: (input: {
    stationType: StationType;
    gameId?: string | null;
    partySize: number;
    nickname?: string;
  }) => Promise<{ ok: boolean; entry?: QueueEntry; error?: string }>;
  createLobby: (input: {
    gameId: string;
    wantedStartMs: number;
    durationH: number;
    quorum: number;
    nickname: string;
    avatar: string;
  }) => Promise<{ ok: boolean; lobby?: Lobby; error?: string }>;
  joinLobby: (
    code: string,
    nickname: string,
    avatar: string
  ) => Promise<{ ok: boolean; lobby?: Lobby; error?: string }>;
  toggleLobbyReady: (code: string) => Promise<ActionResult>;
  lockLobby: (code: string) => Promise<{
    ok: boolean;
    bookingCode?: string;
    stationName?: string;
    error?: string;
  }>;
  simulateBotJoinLobby: (code: string) => void;
  startSession: (stationId: string, minutes: number) => Promise<ActionResult>;
  extendSession: (stationId: string, minutes: number) => Promise<ActionResult>;
  closeSession: (stationId: string) => Promise<ActionResult>;
  toggleStationActive: (stationId: string) => Promise<ActionResult>;
  checkInBooking: (code: string) => Promise<ActionResult>;
  toggleDemoExpo: () => void;
  resetDemoData: () => void;
}

const VenueContext = createContext<VenueContextValue | null>(null);
const VenueClockContext = createContext<number>(Date.UTC(2026, 11, 15, 16, 0, 0));

const STATIC_FALLBACK_NOW = Date.UTC(2026, 11, 15, 16, 0, 0);

function stationSlugOrder(slug?: string | null): number {
  if (!slug) return 999;
  const match = /(\d+)$/.exec(slug);
  return match ? Number(match[1]) : 999;
}

function mapSupabaseBookingRow(row: Record<string, unknown>): StationBookingSlot | null {
  const range = parsePgRange(row.during as string | null);
  if (!range) return null;
  return {
    id: String(row.id),
    code: String(row.code ?? ""),
    station_id: String(row.station_id),
    user_id: (row.user_id as string | null) ?? null,
    lobby_id: (row.lobby_id as string | null) ?? null,
    game_id: (row.game_id as string | null) ?? null,
    start_at: range.start_at,
    end_at: range.end_at,
    party_size: Number(row.party_size ?? 1),
    status: (row.status as StationBookingSlot["status"]) ?? "confirmed",
    expires_at: (row.expires_at as string | null) ?? null,
    amount_idr: row.amount_idr !== undefined ? Number(row.amount_idr) : undefined,
    payment_method: (row.payment_method as string | null) ?? null,
    payment_status:
      (row.payment_status as StationBookingSlot["payment_status"]) ?? undefined,
    order_id: (row.order_id as string | null) ?? null,
    paid_at: (row.paid_at as string | null) ?? null,
    customer_name: (row.customer_name as string | null) ?? null,
    customer_phone: (row.customer_phone as string | null) ?? null,
  };
}

export function VenueProvider({ children }: { children: ReactNode }) {
  const [nowMs, setNowMs] = useState<number>(STATIC_FALLBACK_NOW);
  const [clockMs, setClockMs] = useState<number>(STATIC_FALLBACK_NOW);
  const serverOffsetRef = useRef<number>(0);
  const getServerNowMs = useCallback(
    () => Date.now() + serverOffsetRef.current,
    []
  );
  const syncServerClock = useCallback(async () => {
    try {
      const reqStart = Date.now();
      const res = await fetch("/api/time", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { serverNowMs?: number };
      const reqEnd = Date.now();
      if (typeof json.serverNowMs === "number") {
        const estimatedNow = json.serverNowMs + (reqEnd - reqStart) / 2;
        serverOffsetRef.current = estimatedNow - reqEnd;
        const synced = getServerNowMs();
        setNowMs(synced);
        setClockMs(synced);
      }
    } catch {
      // ignore offline/transient fetch failure
    }
  }, [getServerNowMs]);
  const isDemoLocal = !isSupabaseConfigured();
  const [connected, setConnected] = useState<boolean>(isDemoLocal);

  const [stations, setStations] = useState<Station[]>(SEED_STATIONS);
  const [games, setGames] = useState<Game[]>(SEED_GAMES);
  const [stationGamesMap, setStationGamesMap] =
    useState<Record<string, string[]>>(STATION_GAME_MAP);
  const [sessions, setSessions] = useState<StationSession[]>(() =>
    isDemoLocal ? buildInitialSessions(STATIC_FALLBACK_NOW) : []
  );
  const [holds, setHolds] = useState<StationHold[]>([]);
  const [bookings, setBookings] = useState<StationBookingSlot[]>(() =>
    isDemoLocal ? buildInitialBookings(STATIC_FALLBACK_NOW) : []
  );
  const [queue, setQueue] = useState<QueueEntry[]>(() =>
    isDemoLocal ? INITIAL_QUEUE : []
  );
  const [lobbies, setLobbies] = useState<Lobby[]>(() =>
    isDemoLocal ? buildInitialLobbies(STATIC_FALLBACK_NOW) : []
  );
  const [demoExpoActive, setDemoExpoActive] = useState<boolean>(false);

  const [currentUser, setCurrentUser] = useState<LocalUser>({
    id: "usr-guest-local",
    nickname: "Pemain Tamu",
    avatar: "kosi-1",
    role: "user",
    isGuest: true,
  });

  const syncLockRef = useRef(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadGuestFallbackFromStorage = useCallback((): LocalUser => {
    const saved =
      typeof window !== "undefined"
        ? window.localStorage.getItem("rentalin-guest")
        : null;
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as LocalUser;
        if (parsed.id && parsed.nickname) {
          return parsed;
        }
      } catch {
        // ignore invalid json
      }
    }
    return {
      id: "usr-guest-local",
      nickname: "Pemain Tamu",
      avatar: "kosi-1",
      role: "user",
      isGuest: true,
    };
  }, []);

  const refreshAuthUser = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const guest = loadGuestFallbackFromStorage();
      setCurrentUser({
        id: "usr-guest-local",
        nickname: guest.nickname || "Pemain Tamu",
        phone: guest.phone,
        avatar: guest.avatar || "kosi-1",
        provider: "guest",
        role: "user",
        isGuest: true,
      });
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name, avatar, role, phone")
      .eq("id", user.id)
      .maybeSingle();

    const guestSaved = loadGuestFallbackFromStorage();
    const metaName =
      (user.user_metadata?.nickname as string | undefined) ||
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      user.email?.split("@")[0];
    const metaPhone =
      (profile?.phone as string | undefined) ||
      (user.user_metadata?.phone as string | undefined) ||
      guestSaved.phone;

    setCurrentUser({
      id: user.id,
      nickname:
        profile?.display_name ||
        metaName ||
        (guestSaved.nickname !== "Pemain Tamu" ? guestSaved.nickname : "Pemain Tamu"),
      phone: metaPhone,
      email: user.email ?? undefined,
      provider: user.is_anonymous ? "guest" : "email",
      avatar: profile?.avatar || guestSaved.avatar || "kosi-1",
      role: (profile?.role as "user" | "admin" | undefined) ?? "user",
      isGuest: Boolean(user.is_anonymous),
    });
  }, [loadGuestFallbackFromStorage]);

  const refreshVenueData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || syncLockRef.current) return;
    syncLockRef.current = true;

    try {
      const [
        stationsRes,
        gamesRes,
        stationGamesRes,
        sessionsRes,
        holdsRes,
        busyRes,
        ownBookingsRes,
        queueRes,
        lobbiesRes,
      ] = await Promise.all([
        supabase.from("stations").select("*"),
        supabase.from("games").select("*"),
        supabase.from("station_games").select("station_id, game_id"),
        supabase.from("sessions").select("*").is("closed_at", null),
        supabase.from("holds").select("*").eq("claimed", false),
        supabase.from("station_busy").select("id, station_id, during, status"),
        supabase
          .from("bookings")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("queue_entries")
          .select("*")
          .in("status", ["waiting", "called"])
          .order("created_at", { ascending: true }),
        supabase
          .from("lobbies")
          .select("*, lobby_members(*)")
          .in("status", ["open", "locked"])
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

      if (stationsRes.data && stationsRes.data.length > 0) {
        const sortedStations = [...stationsRes.data]
          .sort(
            (a, b) =>
              stationSlugOrder(a.slug as string | null) -
              stationSlugOrder(b.slug as string | null)
          )
          .map((s) => ({
            id: String(s.id),
            slug: (s.slug as string | null) ?? undefined,
            name: String(s.name),
            type: s.type as StationType,
            floor: Number(s.floor ?? 1) === 2 ? (2 as const) : (1 as const),
            console: (s.console as string | null) ?? null,
            capacity: Number(s.capacity ?? 4),
            price_per_hour: Number(s.price_per_hour ?? 8000),
            grid_x: Number(s.grid_x ?? 1),
            grid_y: Number(s.grid_y ?? 1),
            grid_w: Number(s.grid_w ?? 4),
            grid_h: Number(s.grid_h ?? 4),
            photo_url: (s.photo_url as string | null) ?? null,
            is_active: Boolean(s.is_active ?? true),
          }));
        setStations(sortedStations);
      }

      if (gamesRes.data && gamesRes.data.length > 0) {
        const seedOrder = new Map(SEED_GAMES.map((g, idx) => [g.slug, idx]));
        const seedBySlug = new Map(SEED_GAMES.map((g) => [g.slug, g]));
        const mappedGames: Game[] = [...gamesRes.data]
          .map((g) => {
            const slug = String(g.slug);
            const fallback = seedBySlug.get(slug);
            const rawPlatforms = (g.platforms as string[] | null) ?? [];
            return {
              id: String(g.id),
              slug,
              title: String(g.title),
              platform: g.platform as Game["platform"],
              platforms:
                rawPlatforms.length > 0
                  ? (rawPlatforms as Game["platforms"])
                  : fallback?.platforms ?? [g.platform as Game["platform"]],
              genre: (g.genre as string[] | null) ?? [],
              players_min: Number(g.players_min ?? 1),
              players_max: Number(g.players_max ?? 4),
              duration_min: Number(g.duration_min ?? 30),
              released_at:
                (g.released_at as string | null) ?? fallback?.released_at,
              is_new: Boolean(g.is_new ?? fallback?.is_new ?? false),
              local_coop: Boolean(g.local_coop ?? fallback?.local_coop ?? false),
              age_rating: String(g.age_rating ?? "3+"),
              cover_url: String(g.cover_url),
              blur: (g.blur as string | null) ?? fallback?.blur,
              cover_mode:
                (g.cover_mode as Game["cover_mode"] | null) ??
                fallback?.cover_mode,
              blurb: String(g.blurb ?? ""),
              accent: String(g.accent ?? "#38BDF8"),
            };
          })
          .sort((a, b) => {
            const oa = seedOrder.get(a.slug) ?? 9999;
            const ob = seedOrder.get(b.slug) ?? 9999;
            return oa - ob;
          });
        setGames(mappedGames);
      }

      if (stationGamesRes.data && stationGamesRes.data.length > 0) {
        const map: Record<string, string[]> = {};
        for (const row of stationGamesRes.data) {
          const sid = String(row.station_id);
          const gid = String(row.game_id);
          if (!map[sid]) map[sid] = [];
          map[sid].push(gid);
        }
        setStationGamesMap(map);
      }

      if (sessionsRes.data) {
        setSessions(
          sessionsRes.data.map((s) => ({
            id: String(s.id),
            station_id: String(s.station_id),
            booking_id: (s.booking_id as string | null) ?? null,
            started_at: String(s.started_at),
            ends_at: String(s.ends_at),
            closed_at: (s.closed_at as string | null) ?? null,
          }))
        );
      }

      if (holdsRes.data) {
        const now = Date.now();
        setHolds(
          holdsRes.data
            .filter((h) => Date.parse(String(h.expires_at)) > now)
            .map((h) => ({
              id: String(h.id),
              station_id: String(h.station_id),
              user_id: String(h.user_id),
              expires_at: String(h.expires_at),
              claimed: Boolean(h.claimed),
            }))
        );
      }

      // Also load this device's own bookings via server cookie (rentalin_guest_token)
      const guestBookingsRes = await fetch("/api/bookings", {
        cache: "no-store",
      })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      // Combine user's own full bookings with anonymized busy slots from station_busy
      const mergedMap = new Map<string, StationBookingSlot>();
      for (const row of ownBookingsRes.data ?? []) {
        const mapped = mapSupabaseBookingRow(row as Record<string, unknown>);
        if (mapped) mergedMap.set(mapped.id, mapped);
      }
      if (guestBookingsRes && Array.isArray(guestBookingsRes.bookings)) {
        for (const gb of guestBookingsRes.bookings as StationBookingSlot[]) {
          if (gb?.id) mergedMap.set(gb.id, gb);
        }
      }
      for (const row of busyRes.data ?? []) {
        const id = String(row.id);
        if (mergedMap.has(id)) continue;
        const mapped = mapSupabaseBookingRow(row as Record<string, unknown>);
        if (mapped) mergedMap.set(id, mapped);
      }
      setBookings(Array.from(mergedMap.values()));

      if (queueRes.data) {
        const ids = Array.from(
          new Set(queueRes.data.map((q) => String(q.user_id)))
        );
        const profileNameById = new Map<string, string>();
        if (ids.length > 0) {
          const { data: profs } = await supabase
            .from("profiles")
            .select("id, display_name")
            .in("id", ids);
          for (const p of profs ?? []) {
            profileNameById.set(String(p.id), String(p.display_name));
          }
        }
        setQueue(
          queueRes.data.map((q) => ({
            id: String(q.id),
            nickname: profileNameById.get(String(q.user_id)) ?? "Pemain",
            station_type: (q.station_type as StationType) ?? "reguler",
            game_id: (q.game_id as string | null) ?? null,
            party_size: Number(q.party_size ?? 1),
            status: q.status as QueueEntry["status"],
            created_at: String(q.created_at),
          }))
        );
      }

      if (lobbiesRes.data) {
        const bookingCodeById = new Map<string, string>();
        for (const b of mergedMap.values()) {
          if (b.code) bookingCodeById.set(b.id, b.code);
        }
        setLobbies(
          lobbiesRes.data.map((l) => {
            const rawMembers = (l.lobby_members as Record<string, unknown>[] | null) ?? [];
            const members: LobbyMember[] = rawMembers.map((m) => ({
              user_id: String(m.user_id),
              nickname: String(m.nickname ?? "Pemain"),
              avatar: String(m.avatar ?? "kosi-1"),
              is_ready: Boolean(m.is_ready),
              joined_at: String(m.joined_at ?? l.created_at),
            }));
            const bId = (l.booking_id as string | null) ?? null;
            return {
              id: String(l.id),
              code: String(l.code),
              host_id: String(l.host_id),
              game_id: String(l.game_id ?? ""),
              wanted_start: String(l.wanted_start),
              duration_h: Number(l.duration_h ?? 2),
              quorum: Number(l.quorum ?? 2),
              status: l.status as Lobby["status"],
              booking_code: bId ? bookingCodeById.get(bId) ?? null : null,
              expires_at: String(l.expires_at),
              members,
            };
          })
        );
      }

      const now = Date.now();
      setNowMs(now);
      setClockMs(now);
    } finally {
      syncLockRef.current = false;
    }
  }, []);

  const scheduleSupabaseRefresh = useCallback(() => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      void refreshVenueData();
    }, 150);
  }, [refreshVenueData]);

  // Initial mount: sync server clock, seed local demo OR hydrate from Supabase
  useEffect(() => {
    const t = getServerNowMs();
    queueMicrotask(() => {
      setNowMs(t);
      setClockMs(t);
      void syncServerClock();

      if (isDemoLocal) {
        setSessions(buildInitialSessions(t));
        setBookings(buildInitialBookings(t));
        setLobbies(buildInitialLobbies(t));
        setCurrentUser(loadGuestFallbackFromStorage());
      } else {
        void refreshAuthUser().then(() => refreshVenueData());
      }
    });
  }, [isDemoLocal, getServerNowMs, syncServerClock, loadGuestFallbackFromStorage, refreshAuthUser, refreshVenueData]);

  // Split 1-second countdown clock from 15-second coarse status ticks (synced to server clock)
  useEffect(() => {
    let coarseCounter = 0;
    const tick = () => {
      if (document.visibilityState === "visible") {
        const now = getServerNowMs();
        setClockMs(now);
        coarseCounter += 1;
        if (coarseCounter >= 15) {
          coarseCounter = 0;
          setNowMs(now);
        }
      }
    };
    const interval = setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === "visible") {
        const now = getServerNowMs();
        coarseCounter = 0;
        setClockMs(now);
        setNowMs(now);
        void syncServerClock();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [getServerNowMs, syncServerClock]);

  // Supabase Auth state listener & Realtime venue:main subscription
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { subscription: authSub },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshAuthUser().then(() => scheduleSupabaseRefresh());
    });

    const channel = supabase
      .channel("venue:main")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "stations" },
        scheduleSupabaseRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sessions" },
        scheduleSupabaseRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "holds" },
        scheduleSupabaseRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings" },
        scheduleSupabaseRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "queue_entries" },
        scheduleSupabaseRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lobbies" },
        scheduleSupabaseRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lobby_members" },
        scheduleSupabaseRefresh
      )
      .subscribe((status) => {
        setConnected(status === "SUBSCRIBED");
      });

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      authSub.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [refreshAuthUser, scheduleSupabaseRefresh]);

  // Cross-tab BroadcastChannel sync for local demo mode
  const bcRef = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    if (!isDemoLocal || typeof BroadcastChannel === "undefined") return;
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
  }, [isDemoLocal]);

  const broadcastState = useCallback((partial: Record<string, unknown>) => {
    bcRef.current?.postMessage(partial);
  }, []);

  // Expo Demo Mode simulation (demo mode only)
  useEffect(() => {
    if (!demoExpoActive || !isDemoLocal) return;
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
  }, [demoExpoActive, isDemoLocal]);

  const getComputedStates = useCallback(
    (slotStartMs?: number, slotEndMs?: number): StationComputedState[] => {
      const start = slotStartMs ?? nowMs;
      const end = slotEndMs ?? nowMs + 60 * 60 * 1000;
      return stations.map((station) => {
        const activeSession =
          sessions.find((s) => s.station_id === station.id && !s.closed_at) ??
          null;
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
    async (nickname: string, avatar: string, phone?: string) => {
      const cleanName = nickname.trim().slice(0, 32) || "Pemain Tamu";
      const cleanPhone = phone?.trim().slice(0, 24);
      setCurrentUser((prev) => {
        const next: LocalUser = {
          ...prev,
          nickname: cleanName,
          avatar,
          ...(cleanPhone !== undefined ? { phone: cleanPhone } : {}),
        };
        window.localStorage.setItem("rentalin-guest", JSON.stringify(next));
        return next;
      });

      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase
            .from("profiles")
            .update({
              display_name: cleanName,
              avatar,
              ...(cleanPhone !== undefined ? { phone: cleanPhone } : {}),
            })
            .eq("id", user.id);
        }
      }
    },
    []
  );

  const loginDemo = useCallback(
    (input: {
      nickname?: string;
      phone?: string;
      email?: string;
      provider: "guest" | "email";
    }) => {
      const cleanName =
        input.nickname?.trim().slice(0, 32) ||
        input.email?.split("@")[0]?.slice(0, 16) ||
        "Pemain";
      setCurrentUser((prev) => {
        const next: LocalUser = {
          ...prev,
          id: prev.id.startsWith("usr-") ? prev.id : `usr-${input.provider}-${Date.now()}`,
          nickname: cleanName,
          phone: input.phone?.trim() ?? prev.phone,
          email: input.email?.trim() ?? prev.email,
          provider: input.provider,
          role: "user",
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
      provider: "guest",
      role: "user",
      isGuest: true,
    };
    setCurrentUser(next);
    window.localStorage.setItem("rentalin-guest", JSON.stringify(next));
  }, []);

  const loginAsGuest = useCallback(
    async (input: { nickname: string; phone: string }): Promise<ActionResult> => {
      const cleanName = input.nickname.trim().slice(0, 32);
      const cleanPhone = input.phone.trim().slice(0, 24);
      if (cleanName.length < 2) {
        return { ok: false, error: "Nama minimal 2 karakter." };
      }
      const digitsCheck = validateIndonesianWhatsApp(cleanPhone);
      if (!digitsCheck.valid) {
        return { ok: false, error: digitsCheck.error ?? "Nomor WhatsApp tidak valid." };
      }
      const verifiedPhone = digitsCheck.display;

      if (isDemoLocal) {
        loginDemo({ nickname: cleanName, phone: verifiedPhone, provider: "guest" });
        return { ok: true };
      }

      // Pure device-based guest identity (stored locally + server guest_token cookie on booking)
      setCurrentUser((prev) => {
        const next: LocalUser = {
          ...prev,
          id: "device-guest",
          nickname: cleanName,
          phone: verifiedPhone,
          provider: "guest",
          role: "user",
          isGuest: false,
        };
        window.localStorage.setItem("rentalin-guest", JSON.stringify(next));
        return next;
      });
      return { ok: true };
    },
    [isDemoLocal, loginDemo]
  );

  const loginWithEmail = useCallback(
    async (input: {
      mode: "login" | "register";
      nickname?: string;
      email: string;
      password: string;
    }) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        loginDemo({
          nickname: input.nickname,
          email: input.email,
          provider: "email",
        });
        return { ok: true };
      }

      if (input.mode === "register") {
        const cleanNick =
          input.nickname?.trim().slice(0, 20) ||
          input.email.split("@")[0]?.slice(0, 16) ||
          "Pemain";
        const { data, error } = await supabase.auth.signUp({
          email: input.email.trim(),
          password: input.password,
          options: {
            data: { nickname: cleanNick, name: cleanNick },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) {
          return { ok: false, error: error.message };
        }
        if (!data.session) {
          return { ok: true, needsEmailConfirmation: true };
        }
        await refreshAuthUser();
        await refreshVenueData();
        return { ok: true };
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: input.email.trim(),
        password: input.password,
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      await refreshAuthUser();
      await refreshVenueData();
      return { ok: true };
    },
    [loginDemo, refreshAuthUser, refreshVenueData]
  );

  const logout = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
      await refreshAuthUser();
      await refreshVenueData();
      return;
    }
    logoutDemo();
  }, [logoutDemo, refreshAuthUser, refreshVenueData]);

  const markLocalBookingPaid = useCallback(
    (code: string, methodId: string, orderId: string, paidAt: string) => {
      const upper = code.toUpperCase();
      setBookings((prev) => {
        const next = prev.map((b) =>
          b.code === upper
            ? {
                ...b,
                status: "confirmed" as const,
                payment_status: "paid" as const,
                payment_method: methodId,
                order_id: orderId,
                paid_at: paidAt,
              }
            : b
        );
        broadcastState({ bookings: next });
        return next;
      });
    },
    [broadcastState]
  );

  const createBooking = useCallback(
    async (input: {
      stationId: string;
      startMs: number;
      hours: number;
      endMs?: number;
      gameId?: string | null;
      partySize: number;
      customerName?: string;
      customerPhone?: string;
    }) => {
      const endMs = input.endMs ?? input.startMs + input.hours * 3600000;
      const customerName = input.customerName ?? currentUser.nickname;
      const customerPhone = input.customerPhone ?? currentUser.phone;

      if (!isDemoLocal) {
        const res = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stationId: input.stationId,
            startIso: new Date(input.startMs).toISOString(),
            endIso: new Date(endMs).toISOString(),
            gameId: input.gameId ?? null,
            partySize: input.partySize,
            customerName,
            customerPhone,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          booking?: StationBookingSlot;
          error?: string;
        };
        if (!res.ok || !json.ok || !json.booking) {
          return {
            ok: false,
            error: json.error ?? "Gagal memesan meja.",
          };
        }
        setBookings((prev) => [
          json.booking!,
          ...prev.filter((b) => b.id !== json.booking!.id),
        ]);
        await refreshVenueData();
        return { ok: true, booking: json.booking };
      }

      const station = stations.find((s) => s.id === input.stationId);
      if (!station || !station.is_active) {
        return { ok: false, error: "Meja sedang dalam perawatan." };
      }

      const now = Date.now();
      const overlap = bookings.some((b) => {
        if (b.station_id !== input.stationId) return false;
        const active =
          b.status === "confirmed" ||
          b.status === "checked_in" ||
          (b.status === "pending" &&
            (!b.expires_at || Date.parse(b.expires_at) > now));
        if (!active) return false;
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
        id: `bk-${now}`,
        code: generateShortCode(6),
        station_id: input.stationId,
        game_id: input.gameId ?? null,
        start_at: new Date(input.startMs).toISOString(),
        end_at: new Date(endMs).toISOString(),
        party_size: input.partySize,
        status: "pending",
        expires_at: new Date(now + 5 * 60000).toISOString(),
        payment_status: "unpaid",
        customer_name: customerName,
        customer_phone: customerPhone ?? null,
      };

      const nextBookings = [...bookings, newBooking];
      setBookings(nextBookings);
      broadcastState({ bookings: nextBookings });

      if (input.startMs <= now + 10 * 60000) {
        const newSes: StationSession = {
          id: `ses-${now}`,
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
    [
      isDemoLocal,
      currentUser.nickname,
      currentUser.phone,
      stations,
      bookings,
      sessions,
      broadcastState,
      refreshVenueData,
    ]
  );

  const joinQueue = useCallback(
    async (input: {
      stationType: StationType;
      gameId?: string | null;
      partySize: number;
      nickname?: string;
    }) => {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          return {
            ok: false,
            error: "Isi nama & WhatsApp dulu untuk ikut antrean.",
          };
        }
        const { data, error } = await supabase
          .from("queue_entries")
          .insert({
            user_id: user.id,
            station_type: input.stationType,
            game_id: input.gameId ?? null,
            party_size: Math.max(1, input.partySize),
            customer_name: input.nickname || currentUser.nickname,
            customer_phone: currentUser.phone ?? null,
          })
          .select("*")
          .single();

        if (error || !data) {
          return { ok: false, error: error?.message ?? "Gagal masuk antrean." };
        }
        await refreshVenueData();
        return {
          ok: true,
          entry: {
            id: String(data.id),
            nickname: currentUser.nickname,
            station_type: input.stationType,
            game_id: (data.game_id as string | null) ?? null,
            party_size: Number(data.party_size ?? input.partySize),
            status: "waiting" as const,
            created_at: String(data.created_at),
          },
        };
      }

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
      return { ok: true, entry };
    },
    [currentUser.nickname, currentUser.phone, refreshVenueData]
  );

  const createLobby = useCallback(
    async (input: {
      gameId: string;
      wantedStartMs: number;
      durationH: number;
      quorum: number;
      nickname: string;
      avatar: string;
    }) => {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          return { ok: false, error: "Isi nama & WhatsApp dulu sebelum membuat lobi." };
        }
        const { data, error } = await supabase.rpc("create_lobby", {
          p_game_id: input.gameId || null,
          p_wanted_start: new Date(input.wantedStartMs).toISOString(),
          p_duration_h: input.durationH,
          p_quorum: input.quorum,
          p_nickname: input.nickname,
          p_avatar: input.avatar,
        });
        if (error || !data) {
          return { ok: false, error: error?.message ?? "Gagal membuat lobi." };
        }
        await refreshVenueData();
        const lobby: Lobby = {
          id: String(data.id),
          code: String(data.code),
          host_id: String(data.host_id),
          game_id: String(data.game_id ?? input.gameId),
          wanted_start: String(data.wanted_start),
          duration_h: Number(data.duration_h),
          quorum: Number(data.quorum),
          status: data.status as Lobby["status"],
          expires_at: String(data.expires_at),
          members: [
            {
              user_id: currentUser.id,
              nickname: input.nickname.trim().slice(0, 16) || "Host",
              avatar: input.avatar,
              is_ready: true,
              joined_at: new Date().toISOString(),
            },
          ],
        };
        return { ok: true, lobby };
      }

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
      return { ok: true, lobby: newLobby };
    },
    [currentUser.id, lobbies, broadcastState, refreshVenueData]
  );

  const joinLobby = useCallback(
    async (code: string, nickname: string, avatar: string) => {
      const cleanCode = code.trim().toUpperCase();
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          return { ok: false, error: "Isi nama & WhatsApp dulu untuk bergabung ke lobi." };
        }
        const { data, error } = await supabase.rpc("join_lobby", {
          p_code: cleanCode,
          p_nickname: nickname,
          p_avatar: avatar,
        });
        if (error || !data) {
          return { ok: false, error: error?.message ?? "Gagal gabung lobi." };
        }
        await refreshVenueData();
        return {
          ok: true,
          lobby: {
            id: String(data.id),
            code: String(data.code),
            host_id: String(data.host_id),
            game_id: String(data.game_id ?? ""),
            wanted_start: String(data.wanted_start),
            duration_h: Number(data.duration_h),
            quorum: Number(data.quorum),
            status: data.status as Lobby["status"],
            expires_at: String(data.expires_at),
            members: [],
          },
        };
      }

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
    [lobbies, currentUser.id, broadcastState, refreshVenueData]
  );

  const toggleLobbyReady = useCallback(
    async (code: string) => {
      const cleanCode = code.trim().toUpperCase();
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.rpc("toggle_lobby_ready", {
          p_lobby_code: cleanCode,
        });
        if (error) return { ok: false, error: error.message };
        await refreshVenueData();
        return { ok: true };
      }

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
      return { ok: true };
    },
    [lobbies, currentUser.id, broadcastState, refreshVenueData]
  );

  const simulateBotJoinLobby = useCallback(
    (code: string) => {
      if (!isDemoLocal) return;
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
    [isDemoLocal, lobbies, broadcastState]
  );

  const lockLobby = useCallback(
    async (code: string) => {
      const cleanCode = code.trim().toUpperCase();
      const target = lobbies.find((l) => l.code === cleanCode);
      if (!target) return { ok: false, error: "Lobi tidak ditemukan." };

      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { data, error } = await supabase.rpc("lock_lobby", {
          p_lobby_id: target.id,
        });
        if (error || !data) {
          return {
            ok: false,
            error: error?.message ?? "Gagal mengunci meja untuk lobi.",
          };
        }
        await refreshVenueData();
        return {
          ok: true,
          bookingCode: String(data.code),
        };
      }

      const readyCount = target.members.filter((m) => m.is_ready).length;
      if (readyCount < target.quorum) {
        return { ok: false, error: "Kuorum siap belum terpenuhi." };
      }

      const startMs = Date.parse(target.wanted_start);
      const endMs = startMs + target.duration_h * 3600000;

      const matchingStations = stations
        .filter((s) => {
          if (!s.is_active || s.capacity < readyCount) return false;
          const gameIds = stationGamesMap[s.id] ?? [];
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

      const res = await createBooking({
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
    [
      lobbies,
      stations,
      stationGamesMap,
      bookings,
      createBooking,
      broadcastState,
      refreshVenueData,
    ]
  );

  const startSession = useCallback(
    async (stationId: string, minutes: number) => {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.rpc("start_session", {
          p_station_id: stationId,
          p_minutes: minutes,
        });
        if (error) return { ok: false, error: error.message };
        await refreshVenueData();
        return { ok: true };
      }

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
      return { ok: true };
    },
    [sessions, broadcastState, refreshVenueData]
  );

  const extendSession = useCallback(
    async (stationId: string, minutes: number) => {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.rpc("extend_session", {
          p_station_id: stationId,
          p_minutes: minutes,
        });
        if (error) return { ok: false, error: error.message };
        await refreshVenueData();
        return { ok: true };
      }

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
      return { ok: true };
    },
    [sessions, broadcastState, refreshVenueData]
  );

  const closeSession = useCallback(
    async (stationId: string) => {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.rpc("close_session", {
          p_station_id: stationId,
        });
        if (error) return { ok: false, error: error.message };
        await refreshVenueData();
        return { ok: true };
      }

      const next = sessions.filter((s) => s.station_id !== stationId);
      setSessions(next);
      broadcastState({ sessions: next });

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
      return { ok: true };
    },
    [sessions, stations, queue, holds, broadcastState, refreshVenueData]
  );

  const toggleStationActive = useCallback(
    async (stationId: string) => {
      const current = stations.find((s) => s.id === stationId);
      if (!current) return { ok: false, error: "Meja tidak ditemukan." };

      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.rpc("set_station_active", {
          p_station_id: stationId,
          p_is_active: !current.is_active,
        });
        if (error) return { ok: false, error: error.message };
        await refreshVenueData();
        return { ok: true };
      }

      const next = stations.map((s) =>
        s.id === stationId ? { ...s, is_active: !s.is_active } : s
      );
      setStations(next);
      broadcastState({ stations: next });
      return { ok: true };
    },
    [stations, broadcastState, refreshVenueData]
  );

  const checkInBooking = useCallback(
    async (code: string) => {
      const cleanCode = code.trim().toUpperCase();
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.rpc("check_in_booking", {
          p_code: cleanCode,
        });
        if (error) return { ok: false, error: error.message };
        await refreshVenueData();
        return { ok: true };
      }
      const target = bookings.find((b) => b.code === cleanCode);
      if (!target) return { ok: false, error: "Kode booking tidak ditemukan." };
      setBookings((prev) =>
        prev.map((b) =>
          b.code === cleanCode ? { ...b, status: "checked_in" } : b
        )
      );
      return { ok: true };
    },
    [bookings, refreshVenueData]
  );

  const toggleDemoExpo = useCallback(() => {
    setDemoExpoActive((prev) => !prev);
  }, []);

  const resetDemoData = useCallback(() => {
    if (!isDemoLocal) {
      void refreshVenueData();
      return;
    }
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
  }, [isDemoLocal, broadcastState, refreshVenueData]);

  const value = useMemo<VenueContextValue>(
    () => ({
      nowMs,
      connected,
      isDemoLocal,
      demoExpoActive,
      stations,
      games,
      stationGamesMap,
      sessions,
      holds,
      bookings,
      queue,
      lobbies,
      currentUser,
      getComputedStates,
      refreshVenueData,
      setCurrentUserProfile,
      loginAsGuest,
      loginWithEmail,
      logout,
      loginDemo,
      logoutDemo,
      createBooking,
      markLocalBookingPaid,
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
      checkInBooking,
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
      stationGamesMap,
      sessions,
      holds,
      bookings,
      queue,
      lobbies,
      currentUser,
      getComputedStates,
      refreshVenueData,
      setCurrentUserProfile,
      loginAsGuest,
      loginWithEmail,
      logout,
      loginDemo,
      logoutDemo,
      createBooking,
      markLocalBookingPaid,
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
      checkInBooking,
      toggleDemoExpo,
      resetDemoData,
    ]
  );

  return (
    <VenueContext.Provider value={value}>
      <VenueClockContext.Provider value={clockMs}>
        {children}
      </VenueClockContext.Provider>
    </VenueContext.Provider>
  );
}

export function useVenue() {
  const ctx = useContext(VenueContext);
  if (!ctx) throw new Error("useVenue must be used inside VenueProvider");
  return ctx;
}

export function useVenueClock() {
  return useContext(VenueClockContext);
}

export function useVenueConnection() {
  const ctx = useContext(VenueContext);
  return {
    connected: ctx?.connected ?? true,
    isDemoLocal: ctx?.isDemoLocal ?? true,
  };
}
