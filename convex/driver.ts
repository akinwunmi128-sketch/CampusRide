import * as output from "./lib/validators";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { v } from "convex/values";
import {
  auth,
  guard,
  requireIdentity,
  requireDriver,
  requireAssignmentOwner,
  iso,
  fail,
  event,
} from "./auth";
import { once } from "./lib/idempotency";
import { point } from "./schema";
import { PASSENGER_CAPACITY } from "./lib/constants";
import { summaries, queue, liveRiders } from "./lib/demand";
import { activeTrip, finish, tripView } from "./assignments";
import {
  eligible,
  pending,
  recommendation,
  reconcileRecommendations,
} from "./recommendations";
import type { DriverDashboardResponse } from "../types/api";
export async function dashboardFor(
  c: QueryCtx,
  token: string,
): Promise<DriverDashboardResponse> {
  const { driver } = await requireDriver(c, token);
  const t = driver.activeAssignmentId
    ? await c.db.get(driver.activeAssignmentId)
    : null;
  const trip = t ? await tripView(c, t) : null;
  return {
    serverTime: iso(),
    summaries: await summaries(c),
    assignment: trip?.reservedCount ? trip : null,
    recommendation: await recommendation(c, driver),
    // Payout fields not yet stored in Convex schema; return safe nulls to satisfy
    // frontend contract. Frontend adapter keeps a demo/local fallback for live mode.
    driver: {
      id: driver._id,
      name: driver.name,
      email: driver.email,
      bankName: driver.bankName ?? null,
      accountNumber: driver.accountNumber ?? null,
      accountName: driver.accountName ?? null,
    },
  };
}
export const dashboard = query({
  returns: output.dashboard,
  args: {},
  handler: async (c) => dashboardFor(c, (await requireIdentity(c)).token),
});
const base = { ...auth, idempotencyKey: v.string() };
export const acceptAssignment = mutation({
  returns: output.assignment,
  args: { ...base, pointId: point },
  handler: async (c, a) => {
    guard(a.secret);
    const { driver: d } = await requireDriver(c, a.token);
    const { pointId, idempotencyKey } = a;
    return once(
      c,
      "acceptAssignment",
      d._id,
      idempotencyKey,
      { pointId },
      async () => {
        if (d.activeAssignmentId) fail("ASSIGNMENT_CONFLICT");
        const o = await pending(c, d._id);
        if (
          !o ||
          o.pointId !== pointId ||
          o.expiresAt <= Date.now() ||
          !(await eligible(c, d))
        )
          fail("NO_ELIGIBLE_PASSENGERS");
        const rows = await queue(c, pointId).take(PASSENGER_CAPACITY);
        if (rows.length !== PASSENGER_CAPACITY) fail("NO_ELIGIBLE_PASSENGERS");
        const now = Date.now();
        const id = await c.db.insert("assignments", {
          driverId: d._id,
          pointId,
          status: "accepted",
          initialReservedCount: rows.length,
          reservedRequestIds: rows.map((r) => r._id),
          acceptedAt: now,
          idempotencyKey,
        });
        for (const r of rows)
          await c.db.patch(r._id, {
            assignmentId: id,
            reservedAt: now,
            status: "reserved",
          });
        await c.db.patch(d._id, { activeAssignmentId: id });
        await c.db.patch(o._id, {
          status: "accepted",
          assignmentId: id,
          respondedAt: now,
        });
        await event(
          c,
          "driver",
          "acceptAssignment",
          "Driver accepted trip",
          pointId,
          id,
        );
        await reconcileRecommendations(c);
        return {
          serverTime: iso(),
          assignment: await tripView(c, (await c.db.get(id))!),
        };
      },
    );
  },
});
function transition(op: "markEnRoute" | "completePickup" | "cancelAssignment") {
  return mutation({
    returns: output.assignment,
    args: {
      ...base,
      assignmentId: v.string(),
      expectedReservedCount: v.optional(v.number()),
    },
    handler: async (c, a) => {
      guard(a.secret);
      const { driver } = await requireDriver(c, a.token);
      const { assignmentId, expectedReservedCount } = a;
      return once(
        c,
        op,
        driver._id,
        a.idempotencyKey,
        { assignmentId, expectedReservedCount },
        async () => {
          const t = await activeTrip(c, assignmentId);
          requireAssignmentOwner(driver, t);
          if (op === "markEnRoute") {
            if (t.status !== "accepted" || !(await liveRiders(c, t)).length)
              fail("ASSIGNMENT_STATE_INVALID");
            await c.db.patch(t._id, {
              status: "en_route",
              enRouteAt: Date.now(),
            });
            await event(c, "driver", op, "Driver on the way", t.pointId, t._id);
          } else
            await finish(
              c,
              t,
              op === "completePickup" ? "pickup" : "driver",
              expectedReservedCount,
            );
          await reconcileRecommendations(c);
          return {
            serverTime: iso(),
            assignment: await tripView(c, (await c.db.get(t._id))!),
          };
        },
      );
    },
  });
}
export const markEnRoute = transition("markEnRoute");
export const cancelAssignment = transition("cancelAssignment");
export const completePickup = transition("completePickup");
