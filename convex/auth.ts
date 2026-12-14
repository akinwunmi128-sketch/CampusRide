import { ConvexError, v } from "convex/values";
import type { QueryCtx, MutationCtx } from "./_generated/server";
import type { ApiErrorCode, PickupPointId } from "../types/api";
export const iso = (ms = Date.now()) => new Date(ms).toISOString();
export function fail(code: ApiErrorCode, retryAt?: string): never {
  throw new ConvexError({ code, ...(retryAt ? { retryAt } : {}) });
}
export const auth = {
  secret: v.string(),
  token: v.string(),
  device: v.string(),
};
export function guard(secret: string) {
  if (!secret || secret !== process.env.RIDE_SECRET) fail("FORBIDDEN");
}
export async function authorize(c: QueryCtx, token: string, role: string) {
  const session = await c.db
    .query("sessions")
    .withIndex("token", (q) => q.eq("token", token))
    .unique();
  if (!session || session.until <= Date.now()) fail("UNAUTHORIZED");
  const user = await c.db.get(session.user);
  if (!user?.active) fail("UNAUTHORIZED");
  if (user.role !== role) fail("FORBIDDEN");
  return user;
}
export async function event(
  c: MutationCtx,
  actor: string,
  action: string,
  message: string,
  pointId: PickupPointId | null = null,
) {
  await c.db.insert("events", { actor, action, message, pointId, at: iso() });
}
