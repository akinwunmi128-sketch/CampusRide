import type { QueryCtx, MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { event, iso } from "./auth";
import type { PickupPointId } from "../types/api";
export const points = ["uphill", "downhill", "agric"] as const;
export function queue(
  c: QueryCtx,
  point: PickupPointId,
  status: "waiting" | "reserved" = "waiting",
) {
  return c.db
    .query("requests")
    .withIndex("queue", (q) =>
      q.eq("status", status).eq("pointId", point).gt("expiresAt", iso()),
    );
}
export function latest(c: QueryCtx, device: string) {
  return c.db
    .query("requests")
    .withIndex("device", (q) => q.eq("device", device))
    .order("desc")
    .first();
}
export function open(c: QueryCtx) {
  return c.db
    .query("trips")
    .withIndex("open", (q) => q.eq("closedAt", null))
    .collect();
}
export async function summary(c: QueryCtx, pointId: PickupPointId) {
  const waiting = await queue(c, pointId).collect(),
    reserved = await queue(c, pointId, "reserved").collect();
  return {
    pointId,
    available: waiting.length,
    reserved: reserved.length,
    enRouteDrivers: (await open(c)).filter(
      (t) => t.pointId === pointId && t.status === "en_route",
    ).length,
    oldestWaitSeconds: waiting.length
      ? Math.floor((Date.now() - Date.parse(waiting[0].createdAt)) / 1000)
      : null,
    recommendationEligible: waiting.length >= 4,
    updatedAt: iso(),
  };
}
export async function studentView(c: QueryCtx, r: Doc<"requests">) {
  const { pointId, status, createdAt, expiresAt } = r;
  return {
    request: {
      id: r._id,
      pointId,
      status,
      createdAt,
      expiresAt,
      retryAt: expiresAt,
      assignmentStatus: r.assignmentId
        ? ((await c.db.get(r.assignmentId))?.status ?? null)
        : null,
    },
    summary: await summary(c, pointId),
  };
}
export function tripView(t: Doc<"trips">) {
  const { _id, _creationTime, driverId, ...rest } = t;
  return { id: _id, ...rest };
}
export async function expire(c: MutationCtx) {
  let count = 0;
  for (const status of ["waiting", "reserved"] as const)
    for (const p of points) {
      const due = await c.db
        .query("requests")
        .withIndex("queue", (q) =>
          q.eq("status", status).eq("pointId", p).lte("expiresAt", iso()),
        )
        .take(100);
      for (const r of due) {
        await c.db.patch(r._id, { status: "expired", closedAt: r.expiresAt });
        if (r.assignmentId) {
          const t = await c.db.get(r.assignmentId);
          if (t && !t.closedAt) {
            const reservedCount = t.reservedCount - 1;
            await c.db.patch(
              t._id,
              reservedCount
                ? { reservedCount }
                : { reservedCount, status: "auto_cancelled", closedAt: iso() },
            );
          }
        }
        count++;
      }
    }
  if (count) await event(c, "system", "expire", count + " requests expired");
}
