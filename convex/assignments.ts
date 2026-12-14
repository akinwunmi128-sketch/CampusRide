import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import type { DriverAssignmentView } from "../types/api";
import { iso, nullable, event, fail } from "./auth";
import { liveRiders } from "./lib/demand";
import { MIN_PICKUP } from "./lib/constants";
export async function tripView(
  c: QueryCtx,
  t: Doc<"assignments">,
): Promise<DriverAssignmentView> {
  return {
    id: t._id,
    pointId: t.pointId,
    status: t.status,
    initialReservedCount: t.initialReservedCount,
    reservedCount:
      t.closedAt === undefined
        ? (await liveRiders(c, t)).length
        : t.reservedRequestIds.length,
    acceptedAt: iso(t.acceptedAt),
    enRouteAt: nullable(t.enRouteAt),
    closedAt: nullable(t.closedAt),
  };
}
export async function activeTrip(c: QueryCtx, id: string) {
  const key = c.db.normalizeId("assignments", id);
  const t = key ? await c.db.get(key) : null;
  if (!t) fail("ASSIGNMENT_NOT_FOUND");
  if (t.closedAt !== undefined) fail("ASSIGNMENT_STATE_INVALID");
  return t;
}
export async function expireOne(c: MutationCtx, requestId: Id<"requests">) {
  const r = await c.db.get(requestId);
  if (!r || r.closedAt !== undefined || r.expiresAt > Date.now()) return false;
  await c.db.patch(requestId, { status: "expired", closedAt: r.expiresAt });
  if (r.assignmentId) {
    const t = await c.db.get(r.assignmentId);
    if (t && t.closedAt === undefined) {
      const reservedRequestIds = t.reservedRequestIds.filter(
        (id) => id !== requestId,
      );
      if (reservedRequestIds.length)
        await c.db.patch(t._id, { reservedRequestIds });
      else {
        await c.db.patch(t._id, {
          reservedRequestIds,
          status: "auto_cancelled",
          cancelledBy: "system",
          closedAt: Date.now(),
          cancelReason: "All requests expired",
        });
        await c.db.patch(t.driverId, { activeAssignmentId: undefined });
        await event(
          c,
          "system",
          "auto_cancelled",
          "All reservations expired",
          t.pointId,
          t._id,
        );
      }
    }
  }
  await event(c, "system", "expired", "Passenger request expired", r.pointId);
  return true;
}
export async function finish(
  c: MutationCtx,
  t: Doc<"assignments">,
  action: "pickup" | "driver" | "admin",
  expected?: number,
  reason?: string,
) {
  const rows = await liveRiders(c, t);
  const done = action === "pickup";
  if (
    done &&
    (t.status !== "en_route" ||
      rows.length !== expected ||
      rows.length < MIN_PICKUP)
  )
    fail(
      "ASSIGNMENT_STATE_INVALID",
      undefined,
      "Refresh the assignment. Pickup requires at least three current reservations.",
    );
  for (const id of t.reservedRequestIds) await expireOne(c, id);
  if (!rows.length) return;
  for (const r of rows)
    await c.db.patch(
      r._id,
      done
        ? { status: "picked_up", closedAt: Date.now() }
        : { status: "waiting", assignmentId: undefined, reservedAt: undefined },
    );
  await c.db.patch(t._id, {
    status: done ? "completed" : "cancelled",
    reservedRequestIds: done ? rows.map((r) => r._id) : [],
    closedAt: Date.now(),
    cancelledBy: action === "pickup" ? undefined : action,
    cancelReason: reason,
  });
  await c.db.patch(t.driverId, { activeAssignmentId: undefined });
  await event(
    c,
    action === "admin" ? "admin" : "driver",
    done ? "completePickup" : "cancelAssignment",
    done
      ? "Picked up " + rows.length + " passengers"
      : "Cancelled trip" + (reason ? " · " + reason : ""),
    t.pointId,
    t._id,
  );
}
