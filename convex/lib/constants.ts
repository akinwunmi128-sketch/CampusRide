import {
  REQUEST_WINDOW_MINUTES,
  DEVICE_COOLDOWN_MINUTES,
} from "../../lib/request-window";

export const PASSENGER_CAPACITY = 4,
  REQUEST_EXPIRY_MS = REQUEST_WINDOW_MINUTES * 60_000,
  DEVICE_COOLDOWN_MS = DEVICE_COOLDOWN_MINUTES * 60_000;
export const PICKUP_POINTS = ["uphill", "downhill", "agric"] as const;
export type PickupPointId = (typeof PICKUP_POINTS)[number];
export const presenceMs = 45000;
export const offerMs = () =>
  Math.min(300000, Math.max(10000, Number(process.env.OFFER_MS) || 60000));
export function lagosMidnight(now: number) {
  return Math.floor((now + 3600000) / 86400000) * 86400000 - 3600000;
}
export const MIN_PICKUP = 3;
