export type StationType = "reguler" | "vip" | "board";

export type PlatformType = "PS4" | "PS5" | "BOARD";

export type StationVisualStatus =
  | "kosong"
  | "dipegang"
  | "sedang_main"
  | "tinggal_10_menit"
  | "dipesan_nanti"
  | "perawatan";

export interface Station {
  id: string;
  slug?: string;
  name: string;
  type: StationType;
  floor: 1 | 2;
  console: string | null;
  capacity: number;
  price_per_hour: number;
  grid_x: number;
  grid_y: number;
  grid_w: number;
  grid_h: number;
  photo_url?: string | null;
  is_active: boolean;
}

export interface Game {
  id: string;
  slug: string;
  title: string;
  platform: PlatformType;
  platforms?: PlatformType[];
  genre: string[];
  players_min: number;
  players_max: number;
  duration_min: number;
  released_at?: string;
  is_new?: boolean;
  local_coop?: boolean;
  age_rating: string;
  cover_url: string;
  blur?: string;
  cover_mode?: "official_art" | "typography";
  blurb: string;
  accent: string;
}

export interface StationSession {
  id: string;
  station_id: string;
  booking_id?: string | null;
  started_at: string;
  ends_at: string;
  closed_at?: string | null;
}

export interface StationHold {
  id: string;
  station_id: string;
  user_id: string;
  expires_at: string;
  claimed: boolean;
}

export interface StationBookingSlot {
  id: string;
  code: string;
  station_id: string;
  user_id?: string | null;
  lobby_id?: string | null;
  game_id?: string | null;
  start_at: string;
  end_at: string;
  party_size: number;
  status: "pending" | "confirmed" | "checked_in" | "done" | "cancelled" | "no_show";
  expires_at?: string | null;
  amount_idr?: number;
  payment_method?: string | null;
  payment_status?: "unpaid" | "pending" | "paid" | "expired" | "failed" | "refunded";
  order_id?: string | null;
  paid_at?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
}

export interface StationComputedState {
  station: Station;
  status: StationVisualStatus;
  remainingMs: number | null;
  session: StationSession | null;
  hold: StationHold | null;
}

export interface LobbyMember {
  user_id: string;
  nickname: string;
  avatar: string;
  is_ready: boolean;
  joined_at: string;
}

export interface Lobby {
  id: string;
  code: string;
  host_id: string;
  game_id: string;
  wanted_start: string;
  duration_h: number;
  quorum: number;
  status: "open" | "locked" | "expired" | "cancelled";
  booking_code?: string | null;
  station_name?: string | null;
  expires_at: string;
  members: LobbyMember[];
}

export interface QueueEntry {
  id: string;
  nickname: string;
  station_type: StationType;
  game_id?: string | null;
  party_size: number;
  status: "waiting" | "called" | "claimed" | "skipped";
  created_at: string;
}
