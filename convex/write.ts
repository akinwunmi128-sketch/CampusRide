import { v } from "convex/values";
import { mutation, internalMutation } from "./_generated/server";
import { driverFor, guard, iso, fail, event } from "./auth";
import { reconcileRecommendations } from "./recommendations";
import { internal } from "./_generated/api";
const s = v.string();
export const migrateAdministrator = internalMutation({
  args: {},
  handler: async (c) => {
    const rows = await c.db.query("users").take(2);
    if (!rows.length) return;
    if (
      rows.length !== 1 ||
      rows[0].role !== "admin" ||
      (await c.db.query("userProfiles").first())
    )
      fail("FORBIDDEN");
    const { email, name, role, active, hash, createdAt, _id } = rows[0];
    await c.db.insert("userProfiles", {
      email,
      name,
      role,
      active,
      hash,
      createdAt: Date.parse(createdAt),
      updatedAt: Date.now(),
      authSubject: _id,
    });
    await c.db.delete(_id);
  },
});
export const bootstrap = internalMutation({
  args: { email: s, hash: s },
  handler: async (c, { email, hash }) => {
    if (
      (await c.db.query("userProfiles").first()) ||
      (await c.db.query("users").first())
    )
      fail("FORBIDDEN");
    await c.db.insert("userProfiles", {
      email,
      hash,
      name: "Administrator",
      authSubject: crypto.randomUUID(),
      active: true,
      role: "admin",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});
export const login = mutation({
  args: {
    secret: s,
    token: s,
    email: s,
    hash: s,
    role: v.union(v.literal("admin"), v.literal("driver")),
  },
  handler: async (c, a) => {
    guard(a.secret);
    const { email, role, token } = a;
    const attempt = await c.db
      .query("attempts")
      .withIndex("email", (q) => q.eq("email", email))
      .unique();
    if (attempt && attempt.until > Date.now() && attempt.count >= 5)
      return { error: "RATE_LIMITED" };
    const u = await c.db
      .query("userProfiles")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    if (!u || u.role !== role || u.hash !== a.hash) {
      if (attempt && attempt.until > Date.now())
        await c.db.patch(attempt._id, { count: attempt.count + 1 });
      else {
        if (attempt) await c.db.delete(attempt._id);
        await c.db.insert("attempts", {
          email,
          count: 1,
          until: Date.now() + 300000,
        });
      }
      return { error: "INVALID_CREDENTIALS" };
    }
    if (!u.active) fail("DRIVER_INACTIVE");
    if (attempt) await c.db.delete(attempt._id);
    const existing = await c.db
      .query("sessions")
      .withIndex("user", (q) => q.eq("user", u._id))
      .take(10);
    if (existing.length === 10) await c.db.delete(existing[0]._id);
    const until = Date.now() + 28800000;
    const sessionId = await c.db.insert("sessions", {
      token,
      user: u._id,
      until,
    });
    await c.scheduler.runAt(until, internal.internal.endSession, { sessionId });
    let id: string = u._id;
    if (role === "driver") {
      const d = await driverFor(c, u._id);
      id = d._id;
      await c.db.patch(d._id, { lastLoginAt: Date.now() });
    }
    await event(c, role, "login", "Signed in", undefined, id);
    return {
      serverTime: iso(),
      session: { role, subjectId: id, expiresAt: iso(until) },
      [role]: { id, email, name: u.name },
    };
  },
});
export const logout = mutation({
  args: { secret: s, token: s },
  handler: async (c, a) => {
    guard(a.secret);
    const session = await c.db
      .query("sessions")
      .withIndex("token", (q) => q.eq("token", a.token))
      .unique();
    if (session) {
      await c.db.delete(session._id);
      await reconcileRecommendations(c);
    }
    return { serverTime: iso() };
  },
});
