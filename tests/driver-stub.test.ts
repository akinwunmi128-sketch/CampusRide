import test from "node:test";
import assert from "node:assert/strict";
import { createDriver } from "../lib/api/admin";
import { getDriverDashboard } from "../lib/api/driver";
import { clearDriverPayout, getDriverPayout, saveDriverPayoutFromCreateInput } from "../lib/api/demo-driver-payout";

function makeSessionStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() { return store.size; },
    clear() { store.clear(); },
    getItem(key: string) { return store.has(key) ? store.get(key)! : null; },
    key(index: number) { return Array.from(store.keys())[index] ?? null; },
    removeItem(key: string) { store.delete(key); },
    setItem(key: string, value: string) { store.set(key, String(value)); },
  };
}

test("createDriver stores trimmed payout details and dashboard returns them (stub)", async () => {
  Object.defineProperty(globalThis, "window", { value: { sessionStorage: makeSessionStorage() }, configurable: true });
  delete process.env.NEXT_PUBLIC_CONVEX_URL;
  clearDriverPayout();

  const row = await createDriver({
    input: {
      name: "  Jane Driver  ",
      email: "  JANE@EXAMPLE.COM  ",
      phone: "  0801  ",
      temporaryPassword: "secret1",
      bankName: "  GTBank  ",
      accountNumber: " 0123 4567 89 ",
      accountName: "  Jane Driver  ",
    },
  });

  assert.equal(row.name, "Jane Driver");
  assert.equal(row.email, "JANE@EXAMPLE.COM");
  assert.equal(row.bankName, "GTBank");
  assert.equal(row.accountNumber, "0123456789");
  assert.equal(row.accountName, "Jane Driver");

  const dashboard = await getDriverDashboard();
  assert.deepEqual(dashboard.driver, {
    id: row.id,
    name: "Jane Driver",
    email: "JANE@EXAMPLE.COM",
    bankName: "GTBank",
    accountNumber: "0123456789",
    accountName: "Jane Driver",
  });
});

test("dashboard returns seeded demo payout when no driver payout is stored", async () => {
  Object.defineProperty(globalThis, "window", { value: { sessionStorage: makeSessionStorage() }, configurable: true });
  delete process.env.NEXT_PUBLIC_CONVEX_URL;
  clearDriverPayout();

  const dashboard = await getDriverDashboard();
  assert.ok(dashboard.driver);
  assert.equal(dashboard.driver?.bankName, "GTBank");
  assert.equal(dashboard.driver?.accountNumber, "0123456789");
  assert.equal(dashboard.driver?.accountName, "CampusRide Demo Driver");
});

test("saveDriverPayoutFromCreateInput preserves leading zeros as string", () => {
  Object.defineProperty(globalThis, "window", { value: { sessionStorage: makeSessionStorage() }, configurable: true });
  clearDriverPayout();
  const row = saveDriverPayoutFromCreateInput({
    name: "Test",
    email: "t@example.com",
    phone: "0",
    temporaryPassword: "secret1",
    bankName: "Access",
    accountNumber: "0012345678",
    accountName: "Test Name",
  });
  assert.equal(row.accountNumber, "0012345678");
  assert.equal(getDriverPayout()?.accountNumber, "0012345678");
});
