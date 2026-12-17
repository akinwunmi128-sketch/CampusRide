import test from "node:test";
import assert from "node:assert/strict";
import type { ConvexClient } from "convex/browser";
import { getFunctionName } from "convex/server";
import { watch } from "../lib/realtime/watch";

test("unsupported analytics cannot break live admin subscriptions", () => {
  const calls: string[] = [];
  const client = {
    onUpdate(ref: Parameters<typeof getFunctionName>[0]) {
      calls.push(getFunctionName(ref));
      return () => {};
    },
  } as unknown as ConvexClient;
  const errors: Error[] = [];
  for (const key of ["admin:overview", "admin:analytics:14", "admin:requests:{}"]) {
    const unsubscribe = watch(client, key, () => {}, (error) => errors.push(error));
    unsubscribe();
  }
  assert.equal(errors.length, 1);
  assert.deepEqual(calls, ["admin:overview", "admin:requests"]);
});
