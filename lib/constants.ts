import type {
  LocationSummary,
  PickupPoint,
  PickupPointId,
} from "@/types/api";

export const PICKUP_POINTS: PickupPoint[] = [
  {
    id: "uphill",
    name: "Uphill / Main Gate",
    shortName: "Uphill",
    landmark: "Main entrance area",
    blurb: "The main gate, lecture halls and admin blocks.",
  },
  {
    id: "downhill",
    name: "Downhill",
    shortName: "Downhill",
    landmark: "Beside the downhill park",
    blurb: "The busiest stop after afternoon lectures.",
  },
  {
    id: "agric",
    name: "Agric",
    shortName: "Agric",
    landmark: "Agric road pickup",
    blurb: "Agric faculty, farms and the far side of campus.",
  },
];

export const POINT_BY_ID: Record<PickupPointId, PickupPoint> = {
  uphill: PICKUP_POINTS[0],
  downhill: PICKUP_POINTS[1],
  agric: PICKUP_POINTS[2],
};

/** PRD 7: individual requests expire 30 minutes after submission. */
export const REQUEST_WINDOW_MINUTES = 30;

/** PRD 7: one tricycle reservation holds four passengers. */
export const RESERVATION_SIZE = 4;

/** A point becomes a recommendation at four waiting passengers. */
export const RECOMMENDATION_THRESHOLD = 4;

/** Student receipt key from PRD 15.1. The only client-persisted value. */
export const RECEIPT_KEY = "campusride.activeRequest.v1";

/** Neutral copy reused across screens while the live service is not connected. */
export const NOT_CONNECTED_MESSAGE =
  "The live queue is not connected yet. This preview shows the empty default state until NEXT_PUBLIC_CONVEX_URL is configured.";

/**
 * Cold-start aggregate for a point. Matches what Convex returns on an empty
 * database, so screens never need a separate "no data" code path.
 */
export function emptySummary(pointId: PickupPointId): LocationSummary {
  return {
    pointId,
    available: 0,
    reserved: 0,
    enRouteDrivers: 0,
    oldestWaitSeconds: null,
    recommendationEligible: false,
    updatedAt: new Date(0).toISOString(),
  };
}

export function emptySummaries(): LocationSummary[] {
  return PICKUP_POINTS.map((point) => emptySummary(point.id));
}
