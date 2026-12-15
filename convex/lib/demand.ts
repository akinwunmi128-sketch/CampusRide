import type { QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { iso } from "../auth";
import {
  PASSENGER_CAPACITY,
  PICKUP_POINTS,
  type PickupPointId,
} from "./constants";
export function queue(
  c: QueryCtx,
  p: PickupPointId,
  status: "waiting" | "reserved" = "waiting",
) {
  // Earlier requests may have a longer lifetime. Keep FIFO across the change.
  return c.db
    .query("requests")
    .withIndex("by_status_point_created", (q) =>
      q.eq("status", status).eq("pointId", p),
    )
    .filter((q) => q.gt(q.field("expiresAt"), Date.now()));
}
export async function liveRiders(c: QueryCtx, t: Doc<"assignments">) {
  const rows = await Promise.all(
    t.reservedRequestIds.map((id) => c.db.get(id)),
  );
  return rows.filter(
    (r): r is Doc<"requests"> =>
      !!r &&
      r.assignmentId === t._id &&
      r.status === "reserved" &&
      r.expiresAt > Date.now(),
  );
}
export async function bounded<T>(rows: Promise<T[]>, max = 1000) {
  const result = await rows;
  if (result.length > max) throw new Error("Pilot capacity exceeded");
  return result;
}
export async function demand(c: QueryCtx, pointId: PickupPointId) {
  const [waiting, reserved, trips] = await Promise.all([
    bounded(queue(c, pointId).take(1001)),
    bounded(queue(c, pointId, "reserved").take(1001)),
    bounded(
      c.db
        .query("assignments")
        .withIndex("by_point_status", (q) =>
          q.eq("pointId", pointId).eq("status", "en_route"),
        )
        .take(1001),
    ),
  ]);
  const live = new Set(reserved.map((r) => r.assignmentId));
  const oldest = waiting[0]?.createdAt;
  return {
    oldest,
    summary: {
      pointId,
      available: waiting.length,
      reserved: reserved.length,
      enRouteDrivers: trips.filter((t) => live.has(t._id)).length,
      oldestWaitSeconds:
        oldest === undefined ? null : Math.floor((Date.now() - oldest) / 1000),
      recommendationEligible: waiting.length >= PASSENGER_CAPACITY,
      updatedAt: iso(),
    },
  };
}
export const summaries = (c: QueryCtx) =>
  Promise.all(PICKUP_POINTS.map(async (p) => (await demand(c, p)).summary));
