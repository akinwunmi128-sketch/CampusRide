import type {
  AdminLiveSnapshot,
  DriverMeSnapshot,
  LocationSummary,
  PickupPointId,
  StudentMeSnapshot,
} from "@/types/api";

/**
 * Realtime channels — PRD 13.1.
 *
 * Convex reactive queries replace manual polling: subscribing to
 * `driver:me`, for example, maps to `useQuery(api.driver.dashboard)` and
 * re-renders whenever the server state changes. The UI never opens a socket or
 * polls by itself.
 *
 * Channel payloads are full snapshots, not deltas (PRD 13.2). Ordering is
 * resolved by the server; the adapter merges the newest snapshot.
 */

export type RealtimeStatus =
  | "unconfigured" // no NEXT_PUBLIC_CONVEX_URL at build time
  | "connecting"
  | "live"
  | "reconnecting"
  | "offline";

export type LocationChannelName =
  | "location:uphill"
  | "location:downhill"
  | "location:agric";

export interface RealtimeClient {
  status: RealtimeStatus;
  subscribe<K extends ChannelName>(
    channel: K,
    handler: (payload: ChannelPayloads[K]) => void,
  ): () => void;
}

export const CHANNELS = {
  studentMe: "student:me",
  driverMe: "driver:me",
  adminLive: "admin:live",
  location(pointId: PickupPointId): LocationChannelName {
    return `location:${pointId}` as LocationChannelName;
  },
} as const;

export type ChannelPayloads = {
  "student:me": StudentMeSnapshot;
  "driver:me": DriverMeSnapshot;
  "admin:live": AdminLiveSnapshot;
  "location:uphill": LocationSummary;
  "location:downhill": LocationSummary;
  "location:agric": LocationSummary;
};

export type ChannelName = keyof ChannelPayloads;
