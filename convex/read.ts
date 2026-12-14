import { query, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { v } from "convex/values";
import { auth, authorize, guard, iso, fail } from "./auth";
import { points, summary, studentView, latest, tripView, open } from "./queue";

// Public invalidation signal only. Private snapshots go through the cookie gateway.
export const revision = query({
  args: {},
  handler: async (c) =>
    (await c.db.query("events").order("desc").first())?._creationTime ?? 0,
});
export function driverRow(u: Doc<"users">, onTrip = false) {
  const { _id, _creationTime, hash, role, ...row } = u;
  return { id: _id, ...row, onTrip };
}
async function assignment(c: QueryCtx, t: Doc<"trips">) {
  const u = await c.db.get(t.driverId);
  return {
    ...tripView(t),
    driverId: t.driverId,
    driverName: u!.name,
    driverPhone: u!.phone,
  };
}
export const snapshot = query({
  args: {
    ...auth,
    op: v.string(),
    filters: v.record(v.string(), v.string()),
    now: v.number(),
  },
  handler: async (c, { op, secret, device, token, filters: f }) => {
    guard(secret);
    const serverTime = iso();
    if (op === "getMeRequest") {
      const r = await latest(c, device);
      if (!r || r.expiresAt <= serverTime) return { serverTime, state: "none" };
      if (r.closedAt)
        return {
          serverTime,
          state: "cooldown",
          retryAt: r.expiresAt,
          lastRequest: {
            pointId: r.pointId,
            status: r.status,
            createdAt: r.createdAt,
          },
        };
      return { serverTime, state: "active", ...(await studentView(c, r)) };
    }
    const summaries = () => Promise.all(points.map((p) => summary(c, p)));
    if (op === "getLocationSummaries")
      return { serverTime, summaries: await summaries() };
    if (op === "getDriverDashboard") {
      const u = await authorize(c, token, "driver");
      const t = (await open(c)).find((t) => t.driverId === u._id);
      const rows = await summaries();
      const best = rows
        .filter((r) => r.recommendationEligible)
        .sort(
          (a, b) =>
            b.available - a.available ||
            b.oldestWaitSeconds! - a.oldestWaitSeconds!,
        )[0];
      return {
        serverTime,
        summaries: rows,
        assignment: t ? tripView(t) : null,
        recommendation:
          t || !best
            ? null
            : {
                pointId: best.pointId,
                available: best.available,
                oldestWaitSeconds: best.oldestWaitSeconds,
              },
      };
    }
    await authorize(c, token, "admin");
    const live = await open(c);
    const events = () => c.db.query("events").order("desc");
    const drivers = async () =>
      (await c.db.query("users").order("desc").collect())
        .filter((u) => u.role === "driver")
        .map((u) =>
          driverRow(
            u,
            live.some((t) => t.driverId === u._id),
          ),
        );
    function activity({ _id, _creationTime, ...row }: Doc<"events">) {
      return { id: _id, ...row };
    }
    if (op === "getAdminOverview") {
      const rows = await summaries();
      const today = await c.db
        .query("requests")
        .withIndex("closed", (q) => q.gte("closedAt", serverTime.slice(0, 10)))
        .collect();
      return {
        serverTime,
        summaries: rows,
        stats: {
          waiting: rows.reduce((n, r) => n + r.available, 0),
          reserved: rows.reduce((n, r) => n + r.reserved, 0),
          enRoute: live.filter((t) => t.status === "en_route").length,
          pickupsToday: today.filter((r) => r.status === "picked_up").length,
          expiredToday: today.filter((r) => r.status === "expired").length,
          activeDrivers: (await drivers()).filter((u) => u.active).length,
        },
        liveAssignments: await Promise.all(live.map((t) => assignment(c, t))),
        recentActivity: (await events().take(15)).map(activity),
      };
    }
    function page<T extends { id: string }>(rows: T[]) {
      const filtered = rows.filter((row) => {
        const x: Record<string, unknown> = { ...row };
        const date = String(x.createdAt ?? x.at ?? "");
        return (
          (!f.pointId || f.pointId === x.pointId) &&
          (!f.driverId || f.driverId === x.driverId) &&
          (!f.actor || f.actor === x.actor) &&
          (!f.from || date >= f.from) &&
          (!f.to || date.slice(0, f.to.length) <= f.to) &&
          (!f.status ||
            f.status === (x.status ?? (x.active ? "active" : "inactive"))) &&
          (!f.q ||
            Object.values(x)
              .join(" ")
              .toLowerCase()
              .includes(f.q.toLowerCase()))
        );
      });
      const start = f.cursor
        ? filtered.findIndex((x) => x.id === f.cursor) + 1
        : 0;
      const items = filtered.slice(start, start + 50);
      return {
        serverTime,
        items,
        nextCursor: start + 50 < filtered.length ? items[49].id : null,
      };
    }
    switch (op) {
      case "getAdminDrivers":
        return page(await drivers());
      case "getAdminActivity":
        return page((await events().collect()).map(activity));
      case "getAdminRequests":
        return page(
          (await c.db.query("requests").order("desc").collect()).map(
            ({ _id, device, _creationTime, closedAt, ...row }) => ({
              id: _id,
              ...row,
            }),
          ),
        );
      case "getAdminAssignments":
        return page(
          await Promise.all(
            (await c.db.query("trips").order("desc").collect()).map((t) =>
              assignment(c, t),
            ),
          ),
        );
      default:
        fail("VALIDATION");
    }
  },
});
export const driverEmail = query({
  args: { secret: v.string(), token: v.string(), id: v.id("users") },
  handler: async (c, a) => {
    guard(a.secret);
    await authorize(c, a.token, "admin");
    const u = await c.db.get(a.id);
    if (!u || u.role !== "driver") fail("VALIDATION");
    return u.email;
  },
});
