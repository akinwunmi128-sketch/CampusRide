import * as output from "./lib/validators";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
  auth,
  event,
  fail,
  guard,
  iso,
  requireIdentity,
  requireStudentDevice,
} from "./auth";
import { point } from "./schema";
import { v } from "convex/values";
import { demand, summaries } from "./lib/demand";
import { once } from "./lib/idempotency";
import { REQUEST_EXPIRY_MS, DEVICE_COOLDOWN_MS } from "./lib/constants";
import { reconcileRecommendations } from "./recommendations";
import type { CreateRequestResponse, MeResponse } from "../types/api";
async function view(
  c: QueryCtx,
  r: Doc<"requests">,
): Promise<CreateRequestResponse> {
  const status = r.assignmentId
    ? (await c.db.get(r.assignmentId))?.status
    : null;
  return {
    serverTime: iso(),
    summary: (await demand(c, r.pointId)).summary,
    request: {
      id: r._id,
      pointId: r.pointId,
      status: r.status,
      createdAt: iso(r.createdAt),
      expiresAt: iso(r.expiresAt),
      retryAt: iso(r.retryAt),
      assignmentStatus:
        status === "accepted" || status === "en_route" ? status : null,
    },
  };
}
export async function me(c: QueryCtx, device: string): Promise<MeResponse> {
  const d = await requireStudentDevice(c, device);
  const r = d?.lastRequestId ? await c.db.get(d.lastRequestId) : null;
  if (!r || r.retryAt <= Date.now())
    return { state: "none", serverTime: iso() };
  if (r.closedAt !== undefined || r.expiresAt <= Date.now())
    return {
      state: "cooldown",
      serverTime: iso(),
      retryAt: iso(r.retryAt),
      lastRequest: {
        pointId: r.pointId,
        status: r.closedAt === undefined ? "expired" : r.status,
        createdAt: iso(r.createdAt),
      },
    };
  return { state: "active", ...(await view(c, r)) };
}
export const getLocationSummaries = query({
  returns: output.locations,
  args: {connection:v.optional(v.string())},
  handler: async (c) => ({ summaries: await summaries(c), serverTime: iso() }),
});
export const getMeRequest = query({
  returns: output.studentState,
  args: {},
  handler: async (c) => me(c, (await requireIdentity(c)).device),
});
export const createRequest = mutation({
  returns: output.created,
  args: { ...auth, pointId: point, idempotencyKey: v.string() },
  handler: async (
    c,
    { secret, device, pointId, idempotencyKey },
  ): Promise<CreateRequestResponse> => {
    guard(secret);
    const d = await requireStudentDevice(c, device);
    const now = Date.now();
    const deviceId = d
      ? d._id
      : await c.db.insert("devices", {
          tokenHash: device,
          createdAt: now,
          lastSeenAt: now,
        });
    return once(
      c,
      "createRequest",
      deviceId,
      idempotencyKey,
      { pointId },
      async () => {
        const r = d?.lastRequestId ? await c.db.get(d.lastRequestId) : null;
        if (r && r.retryAt > now)
          fail(
            r.closedAt === undefined && r.expiresAt > now
              ? "ACTIVE_REQUEST_EXISTS"
              : "DEVICE_COOLDOWN",
            r.retryAt,
          );
        // A second limit also bounds fresh-cookie bursts across the campus.
        const recent = await c.db
          .query("requests")
          .withIndex("created", (q) => q.gt("createdAt", now - 10000))
          .take(100);
        if (recent.length === 100)
          fail("RATE_LIMITED", recent[0].createdAt + 10000);
        const expiresAt = now + REQUEST_EXPIRY_MS;
        const retryAt = now + DEVICE_COOLDOWN_MS;
        const requestId = await c.db.insert("requests", {
          deviceId,
          pointId,
          idempotencyKey,
          createdAt: now,
          status: "waiting",
          expiresAt,
          retryAt,
        });
        await c.db.patch(deviceId, {
          lastSeenAt: now,
          lastRequestAt: now,
          lastRequestId: requestId,
        });
        await c.scheduler.runAt(expiresAt, internal.internal.expireRequest, {
          requestId,
        });
        // Recheck the pointer at 20 minutes so subscribed clients leave cooldown.
        await c.scheduler.runAt(retryAt, internal.internal.expireRequest, {
          requestId,
        });
        await event(
          c,
          "student",
          "createRequest",
          "Student joined queue",
          pointId,
        );
        await reconcileRecommendations(c);
        return view(c, (await c.db.get(requestId))!);
      },
    );
  },
});
