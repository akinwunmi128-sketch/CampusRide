import { internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { expireOne } from "./assignments";
import { reconcileRecommendations } from "./recommendations";
export const expireRequest = internalMutation({
  args: { requestId: v.id("requests") },
  handler: async (c, a) => {
    if (await expireOne(c, a.requestId)) await reconcileRecommendations(c);
    // A completed request stays in history. Clear the device pointer at the
    // deadline to wake a cooldown subscription even after an early pickup.
    const r = await c.db.get(a.requestId);
    if (
      r &&
      r.retryAt <= Date.now() &&
      (await c.db.get(r.deviceId))?.lastRequestId === r._id
    )
      await c.db.patch(r.deviceId, { lastRequestId: undefined });
  },
});
export const expireRequests = internalMutation({
  args: {},
  handler: async (c) => {
    for (const status of ["waiting", "reserved"] as const) {
      for (const r of await c.db
        .query("requests")
        .withIndex("by_status_expiry", (q) =>
          q.eq("status", status).lte("expiresAt", Date.now()),
        )
        .take(100))
        await expireOne(c, r._id);
    }
    await reconcileRecommendations(c);
  },
});
export const expireRecommendations = internalMutation({
  args: {},
  handler: reconcileRecommendations,
});
export const endSession = internalMutation({
  args: { sessionId: v.id("sessions") },
  handler: async (c, { sessionId }) => {
    const s = await c.db.get(sessionId);
    if (s && s.until <= Date.now()) {
      await c.db.delete(sessionId);
      await reconcileRecommendations(c);
    }
  },
});
export const pruneIdempotencyKeys = internalMutation({
  args: {},
  handler: async (c) => {
    for (const k of await c.db
      .query("idempotencyKeys")
      .withIndex("by_created", (q) => q.lt("createdAt", Date.now() - 86400000))
      .take(500))
      await c.db.delete(k._id);
    for (const table of ["sessions", "attempts"] as const)
      for (const row of await c.db
        .query(table)
        .withIndex("until", (q) => q.lt("until", Date.now()))
        .take(500))
        await c.db.delete(row._id);
  },
});
