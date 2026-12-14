import { convexTest } from "convex-test";
import { test, expect, vi, afterEach } from "vitest";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";
const modules = import.meta.glob("../convex/**/*.{ts,js}");
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});
async function setup() {
  vi.useFakeTimers();
  const secret = "test-only";
  vi.stubEnv("RIDE_SECRET", secret);
  const t = convexTest(schema, modules);
  const auth = { secret, token: "driver", device: "d" };
  await t.run(async (c) => {
    const user = await c.db.insert("users", {
      name: "Driver",
      email: "a@test",
      role: "driver",
      phone: "1",
      hash: "unused",
      active: true,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    });
    await c.db.insert("sessions", {
      user,
      token: "driver",
      until: Date.now() + 86400000,
    });
  });
  const change = (op, input = {}, device = "d", key = crypto.randomUUID()) =>
    t.mutation(api.write.change, { ...auth, device, op, input, key });
  const join = (device, key) =>
    change("createRequest", { pointId: "agric" }, device, key);
  const dashboard = () =>
    t.query(api.read.snapshot, {
      ...auth,
      op: "getDriverDashboard",
      filters: {},
      now: Date.now(),
    });
  return { join, t, change, dashboard };
}
test("partial expiry reduces the count, stale pickup fails and final expiry closes the trip", async () => {
  const { join, t, change, dashboard } = await setup();
  await join("first");
  vi.advanceTimersByTime(60000);
  for (const d of ["2", "3", "4"]) await join(d);
  const { assignment } = await change("acceptAssignment", { pointId: "agric" });
  const assignmentId = assignment.id;
  await change("markEnRoute", { assignmentId });
  vi.advanceTimersByTime(29 * 60000);
  await t.mutation(internal.internal.sweep, {});
  expect((await dashboard()).assignment.reservedCount).toBe(3);
  await expect(
    change("completePickup", { assignmentId, expectedReservedCount: 4 }),
  ).rejects.toThrow(/ASSIGNMENT_STATE_INVALID/);
  vi.advanceTimersByTime(61000);
  await t.mutation(internal.internal.sweep, {});
  expect((await dashboard()).assignment).toBeNull();
  expect((await t.run((c) => c.db.get(assignmentId))).status).toBe(
    "auto_cancelled",
  );
});
test("keys are subject-bound, reservations are FIFO and cancellation preserves expiry", async () => {
  const { join, t, change, dashboard } = await setup();
  const key = crypto.randomUUID();
  const first = await join("first", key);
  expect(await join("first", key)).toEqual(first);
  await expect(join("other", key)).rejects.toThrow(/FORBIDDEN/);
  await expect(join("first")).rejects.toThrow(/ACTIVE_REQUEST_EXISTS/);
  for (const d of ["2", "3", "4", "5"]) {
    vi.advanceTimersByTime(1000);
    await join(d);
  }
  expect((await dashboard()).recommendation.available).toBe(5);
  const { assignment } = await change("acceptAssignment", { pointId: "agric" });
  const rows = () => t.run((c) => c.db.query("requests").collect());
  expect((await rows()).map((r) => r.status)).toEqual([
    "reserved",
    "reserved",
    "reserved",
    "reserved",
    "waiting",
  ]);
  await change("cancelAssignment", { assignmentId: assignment.id });
  expect((await rows())[0]).toMatchObject({
    status: "waiting",
    expiresAt: first.request.expiresAt,
    assignmentId: null,
  });
});
