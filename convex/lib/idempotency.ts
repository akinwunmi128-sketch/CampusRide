import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import type { MutationCtx } from "../_generated/server";
import { fail } from "../auth";
export async function once<T>(
  c: MutationCtx,
  scope: string,
  subjectId: string,
  key: string,
  input: object,
  run: () => Promise<T>,
): Promise<T> {
  if (!/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(key))
    fail("VALIDATION");
  const inputHash = bytesToHex(
    sha256(
      new TextEncoder().encode(
        JSON.stringify(input, Object.keys(input).sort()),
      ),
    ),
  );
  const prior = await c.db
    .query("idempotencyKeys")
    .withIndex("by_scope_key", (q) => q.eq("scope", scope).eq("key", key))
    .unique();
  if (prior) {
    if (prior.subjectId !== subjectId) fail("FORBIDDEN");
    if (prior.inputHash !== inputHash) fail("VALIDATION");
    return JSON.parse(prior.resultJson);
  }
  const result = await run();
  await c.db.insert("idempotencyKeys", {
    scope,
    key,
    subjectId,
    inputHash,
    resultJson: JSON.stringify(result),
    createdAt: Date.now(),
  });
  return result;
}
