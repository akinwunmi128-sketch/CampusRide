import { v } from "convex/values";
import { mutation, internalMutation } from "./_generated/server";
import { auth, authorize, event, guard, iso, fail } from "./auth";
import { expire, latest, queue, studentView, tripView, open } from "./queue";
import { driverRow } from "./read";
import { point } from "./schema";
const s = v.string();
export const bootstrap = internalMutation({
  args: { email: s, hash: s },
  handler: async (c, { email, hash }) => {
    if (await c.db.query("users").first()) fail("FORBIDDEN");
    await c.db.insert("users", {
      email,
      hash,
      name: "Administrator",
      phone: "",
      active: true,
      role: "admin",
      createdAt: iso(),
      lastLoginAt: null,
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
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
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
    const until = Date.now() + 28800000;
    await c.db.insert("sessions", { token, user: u._id, until });
    await c.db.patch(u._id, { lastLoginAt: iso() });
    return {
      serverTime: iso(),
      session: { role, subjectId: u._id, expiresAt: iso(until) },
      [role]: { id: u._id, email, name: u.name },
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
    if (session) await c.db.delete(session._id);
    return { serverTime: iso() };
  },
});
export const change = mutation({
  args: {
    ...auth,
    op: s,
    key: s,
    input: v.object({
      pointId: v.optional(point),
      assignmentId: v.optional(s),
      expectedReservedCount: v.optional(v.number()),
      driverId: v.optional(s),
      active: v.optional(v.boolean()),
      reason: v.optional(s),
      email: v.optional(s),
      name: v.optional(s),
      phone: v.optional(s),
      hash: v.optional(s),
    }),
  },
  handler: async (c, { op, key, secret, device, token, input: i }) => {
    guard(secret);
    if (!/^[a-f0-9-]{36}$/i.test(key)) fail("VALIDATION");
    const student = op === "createRequest";
    const admin = [
      "createDriver",
      "setDriverActive",
      "resetDriverPassword",
      "forceCancelAssignment",
    ].includes(op);
    const user = student
      ? null
      : await authorize(c, token, admin ? "admin" : "driver");
    const subject = user ? user._id : device;
    const prior = await c.db
      .query("keys")
      .withIndex("lookup", (q) => q.eq("op", op).eq("key", key))
      .unique();
    if (prior) {
      if (prior.subject !== subject) fail("FORBIDDEN");
      return prior.result;
    }
    const serverTime = iso();
    async function save(data: object, message: string, p = i.pointId) {
      const result = { serverTime, ...data };
      await c.db.insert("keys", { key, subject, op, result });
      await event(c, user?.role ?? "student", op, message, p);
      return result;
    }
    if (student) {
      if (!i.pointId) fail("VALIDATION");
      const r = await latest(c, device);
      if (r && r.expiresAt > serverTime)
        fail(
          r.closedAt ? "DEVICE_COOLDOWN" : "ACTIVE_REQUEST_EXISTS",
          r.expiresAt,
        );
      const id = await c.db.insert("requests", {
        device,
        pointId: i.pointId,
        status: "waiting",
        createdAt: serverTime,
        expiresAt: iso(Date.now() + 1800000),
        assignmentId: null,
        closedAt: null,
      });
      return save(
        await studentView(c, (await c.db.get(id))!),
        "Student joined queue",
      );
    }
    if (op === "createDriver") {
      const { name, email, phone, hash } = i;
      if (
        !name?.trim() ||
        !email ||
        !phone?.trim() ||
        !hash ||
        (await c.db
          .query("users")
          .withIndex("email", (q) => q.eq("email", email))
          .first())
      )
        fail("VALIDATION");
      const id = await c.db.insert("users", {
        name,
        email,
        phone,
        hash,
        role: "driver",
        active: true,
        createdAt: serverTime,
        lastLoginAt: null,
      });
      return save(driverRow((await c.db.get(id))!), "Created driver " + name);
    }
    if (op === "setDriverActive" || op === "resetDriverPassword") {
      const id = c.db.normalizeId("users", i.driverId ?? "");
      const u = id && (await c.db.get(id));
      if (!u || u.role !== "driver") fail("VALIDATION");
      if (op === "setDriverActive") {
        if (i.active === undefined) fail("VALIDATION");
        if (!i.active && (await open(c)).some((t) => t.driverId === u._id))
          fail("ASSIGNMENT_CONFLICT");
        await c.db.patch(u._id, { active: i.active });
      } else {
        if (!i.hash) fail("VALIDATION");
        await c.db.patch(u._id, { hash: i.hash });
      }
      for (const session of await c.db
        .query("sessions")
        .withIndex("user", (q) => q.eq("user", u._id))
        .collect())
        await c.db.delete(session._id);
      return save({}, op + " · " + u.name);
    }
    await expire(c);
    if (op === "acceptAssignment") {
      const driverId = user!._id,
        pointId = i.pointId;
      if (!pointId) fail("VALIDATION");
      if ((await open(c)).some((t) => t.driverId === driverId))
        fail("ASSIGNMENT_CONFLICT");
      const group = await queue(c, pointId).take(4);
      if (group.length !== 4) fail("NO_ELIGIBLE_PASSENGERS");
      const id = await c.db.insert("trips", {
        pointId,
        driverId,
        status: "accepted",
        reservedCount: 4,
        initialReservedCount: 4,
        acceptedAt: serverTime,
        enRouteAt: null,
        closedAt: null,
      });
      for (const r of group)
        await c.db.patch(r._id, { assignmentId: id, status: "reserved" });
      return save(
        { assignment: tripView((await c.db.get(id))!) },
        user!.name + " accepted trip",
      );
    }
    const id = c.db.normalizeId("trips", i.assignmentId ?? "");
    if (!id) fail("ASSIGNMENT_NOT_FOUND");
    const t = await c.db.get(id);
    if (!t) fail("ASSIGNMENT_NOT_FOUND");
    if (!admin && t.driverId !== user!._id) fail("FORBIDDEN");
    if (t.closedAt) fail("ASSIGNMENT_STATE_INVALID");
    if (op === "markEnRoute") {
      if (t.status !== "accepted") fail("ASSIGNMENT_STATE_INVALID");
      await c.db.patch(id, { status: "en_route", enRouteAt: serverTime });
    } else {
      const done = op === "completePickup";
      if (
        done &&
        (t.status !== "en_route" || i.expectedReservedCount !== t.reservedCount)
      )
        fail("ASSIGNMENT_STATE_INVALID");
      if (!done && !["cancelAssignment", "forceCancelAssignment"].includes(op))
        fail("VALIDATION");
      if (admin && !i.reason?.trim()) fail("VALIDATION");
      const rows = await c.db
        .query("requests")
        .withIndex("trip", (q) => q.eq("assignmentId", id))
        .collect();
      for (const r of rows)
        if (r.status === "reserved") {
          if (r.expiresAt <= serverTime) fail("ASSIGNMENT_STATE_INVALID");
          await c.db.patch(
            r._id,
            done
              ? { status: "picked_up", closedAt: serverTime }
              : { status: "waiting", assignmentId: null },
          );
        }
      await c.db.patch(id, {
        status: done ? "completed" : "cancelled",
        closedAt: serverTime,
        reservedCount: done ? t.reservedCount : 0,
      });
    }
    return save(
      { assignment: tripView((await c.db.get(id))!) },
      user!.name + " · " + op + (admin ? " · " + i.reason : ""),
      t.pointId,
    );
  },
});
