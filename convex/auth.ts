import { ConvexError, v } from "convex/values";
import type { QueryCtx, MutationCtx } from "./_generated/server";
import type { ApiErrorCode, PickupPointId, ActivityActor } from "../types/api";
import type { Doc, Id } from "./_generated/dataModel";
export const iso = (ms = Date.now()) => new Date(ms).toISOString();
export const nullable = (ms?: number) => (ms === undefined ? null : iso(ms));
export function fail(
  code: ApiErrorCode,
  retryAt?: number,
  message?: string,
): never {
  throw new ConvexError({
    code,
    message: message ?? code.replaceAll("_", " ").toLowerCase(),
    ...(retryAt ? { retryAt: iso(retryAt) } : {}),
  });
}
export const auth = {
  secret: v.string(),
  token: v.string(),
  device: v.string(),
};
export function guard(secret: string) {
  if (!secret || secret !== process.env.RIDE_SECRET) fail("FORBIDDEN");
}
export async function requireIdentity(c: QueryCtx) {
  const u = await c.auth.getUserIdentity();
  if (!u || !u.subject || typeof u.session !== "string") fail("UNAUTHORIZED");
  return { device: u.subject, token: u.session };
}
export async function requireStudentDevice(c: QueryCtx, device: string) {
  if (!device) fail("UNAUTHORIZED");
  return c.db
    .query("devices")
    .withIndex("by_token", (q) => q.eq("tokenHash", device))
    .unique();
}
export async function sessionFor(c: QueryCtx, token: string) {
  const session = await c.db
    .query("sessions")
    .withIndex("token", (q) => q.eq("token", token))
    .unique();
  if (!session || session.until <= Date.now()) fail("UNAUTHORIZED");
  const u = await c.db.get(session.user);
  if (!u?.active) fail("UNAUTHORIZED");
  return { u, session };
}
export async function requireAdmin(c: QueryCtx, token: string) {
  const { u } = await sessionFor(c, token);
  if (u.role !== "admin") fail("FORBIDDEN");
  return u;
}
export async function driverFor(c: QueryCtx, user: Id<"userProfiles">) {
  const d = await c.db
    .query("drivers")
    .withIndex("by_user", (q) => q.eq("userId", user))
    .unique();
  if (!d?.active) fail("DRIVER_INACTIVE");
  return d;
}
export async function requireDriver(c: QueryCtx, token: string) {
  const { u, session } = await sessionFor(c, token);
  if (u.role !== "driver") fail("FORBIDDEN");
  return { driver: await driverFor(c, u._id), session };
}
export function requireAssignmentOwner(
  d: Doc<"drivers">,
  t: Doc<"assignments">,
) {
  if (t.driverId !== d._id) fail("FORBIDDEN");
}
export async function event(
  c: MutationCtx,
  actor: ActivityActor,
  action: string,
  message: string,
  pointId?: PickupPointId,
  subjectId?: string,
) {
  await c.db.insert("events", {
    actor,
    action,
    message,
    pointId,
    subjectId,
    at: Date.now(),
  });
}
