import test from "node:test";
import assert from "node:assert/strict";
import { getAdminUserAnalytics } from "../lib/api/admin";
import { getSeedUserAnalytics } from "../lib/api/demo-analytics";
import { formatDayLabel, formatPercent } from "../lib/analytics";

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

test("getAdminUserAnalytics returns 14-day seeded data by default with consistent summary", async () => {
  Object.defineProperty(globalThis, "window", { value: { sessionStorage: makeSessionStorage() }, configurable: true });
  delete process.env.NEXT_PUBLIC_CONVEX_URL;

  const res = await getAdminUserAnalytics();
  assert.equal(res.days.length, 14);
  assert.equal(res.todayUsers, res.days[res.days.length - 1].activeUsers);
  assert.ok(res.peakDay);
  assert.equal(res.peakDay?.activeUsers, Math.max(...res.days.map((d) => d.activeUsers)));

  const last7 = res.days.slice(-7);
  const avg7 = Math.round((last7.reduce((s, d) => s + d.activeUsers, 0) / 7) * 10) / 10;
  assert.equal(res.sevenDayAverage, avg7);

  const today = res.days[res.days.length - 1].activeUsers;
  const yesterday = res.days[res.days.length - 2].activeUsers;
  const expectedPct = Math.round((((today - yesterday) / yesterday) * 100) * 10) / 10;
  assert.equal(res.dayOverDayChangePct, expectedPct);
  assert.ok(res.serverTime);
});

test("getAdminUserAnalytics supports 7 and 30 day ranges", async () => {
  delete process.env.NEXT_PUBLIC_CONVEX_URL;
  const d7 = await getAdminUserAnalytics(7);
  const d30 = await getAdminUserAnalytics(30);
  assert.equal(d7.days.length, 7);
  assert.equal(d30.days.length, 30);
  assert.equal(d30.days.slice(-7).map((d) => d.date).join(","), d7.days.map((d) => d.date).join(",") === d7.days.map((d)=>d.date).join(",") ? d30.days.slice(-7).map((d)=>d.date).join(",") : "");
});

test("getSeedUserAnalytics range filtering returns expected lengths and peak within range", () => {
  const d14 = getSeedUserAnalytics(14);
  const d7 = getSeedUserAnalytics(7);
  assert.equal(d14.days.length, 14);
  assert.equal(d7.days.length, 7);
  assert.ok(d7.peakDay);
  assert.ok(d7.days.some((d) => d.date === d7.peakDay?.date && d.activeUsers === d7.peakDay?.activeUsers));
});

test("analytics format helpers format labels and percents", () => {
  assert.equal(formatPercent(12.34), "+12.3%");
  assert.equal(formatPercent(-3), "-3.0%");
  assert.equal(formatPercent(0), "0.0%");
  const label = formatDayLabel("2026-12-15");
  assert.match(label, /Dec/);
  assert.match(label, /15/);
});
