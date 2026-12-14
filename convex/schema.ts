import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
export const point = v.union(
  v.literal("uphill"),
  v.literal("downhill"),
  v.literal("agric"),
);
const s = v.string(),
  n = v.number(),
  time = v.union(s, v.null());
export default defineSchema({
  users: defineTable({
    email: s,
    name: s,
    phone: s,
    role: v.union(v.literal("driver"), v.literal("admin")),
    hash: s,
    active: v.boolean(),
    lastLoginAt: time,
    createdAt: s,
  }).index("email", ["email"]),
  sessions: defineTable({ token: s, user: v.id("users"), until: n })
    .index("token", ["token"])
    .index("user", ["user"])
    .index("until", ["until"]),
  attempts: defineTable({ email: s, count: n, until: n })
    .index("email", ["email"])
    .index("until", ["until"]),
  requests: defineTable({
    device: s,
    pointId: point,
    status: v.union(
      ...(
        ["waiting", "reserved", "expired", "picked_up", "cancelled"] as const
      ).map((x) => v.literal(x)),
    ),
    createdAt: s,
    expiresAt: s,
    assignmentId: v.union(v.id("trips"), v.null()),
    closedAt: time,
  })
    .index("device", ["device"])
    .index("queue", ["status", "pointId", "expiresAt"])
    .index("trip", ["assignmentId"])
    .index("closed", ["closedAt"]),
  trips: defineTable({
    driverId: v.id("users"),
    pointId: point,
    status: v.union(
      ...(
        [
          "accepted",
          "en_route",
          "completed",
          "cancelled",
          "auto_cancelled",
        ] as const
      ).map((x) => v.literal(x)),
    ),
    reservedCount: n,
    initialReservedCount: n,
    acceptedAt: s,
    enRouteAt: time,
    closedAt: time,
  }).index("open", ["closedAt", "driverId"]),
  events: defineTable({
    actor: s,
    action: s,
    message: s,
    pointId: v.union(point, v.null()),
    at: s,
  }),
  keys: defineTable({ op: s, key: s, subject: s, result: v.any() }).index(
    "lookup",
    ["op", "key"],
  ),
});
