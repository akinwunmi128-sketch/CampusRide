import {
  isLiveBackendConfigured,
  newIdempotencyKey,
  notConfiguredError,
  syncServerClock,
} from "./client";
import { emptySummaries } from "@/lib/constants";
import type {
  CreateRequestResponse,
  LocationSummary,
  MeResponse,
  PickupPointId,
  RequestReceipt,
} from "@/types/api";

/**
 * Student adapter — PRD 14.1.
 *
 * INTEGRATION POINT: each function body below is replaced by a thin call to
 * the generated Convex functions, e.g.
 *
 *   const me = await convex.query(api.student.getMeRequest, {
 *     receiptRequestId: receipt?.requestId ?? null,
 *   });
 *
 * The return values must keep these exact shapes. Do not let components import
 * `convex/react`; keep the dependency boundary here.
 */

export interface CreateRequestInput {
  pointId: PickupPointId;
  idempotencyKey: string;
}

export async function getMeRequest(
  receipt: RequestReceipt | null,
): Promise<MeResponse> {
  void receipt;

  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return { state: "none", serverTime };
  }

  // Deliberately fail loudly instead of inventing state: once a URL exists,
  // this adapter must be bound to `convex/generated/api` before shipping.
  throw notConfiguredError();
}

export async function createRequest(
  input: CreateRequestInput,
): Promise<CreateRequestResponse> {
  if (!input.idempotencyKey) {
    throw new Error("createRequest requires an idempotency key");
  }

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}

/**
 * Public aggregate used by the landing-page demand preview. Convex exposes the
 * same data through `location:{pointId}`; this query is the initial snapshot.
 */
export async function getLocationSummaries(): Promise<LocationSummary[]> {
  if (!isLiveBackendConfigured()) {
    return emptySummaries();
  }

  throw notConfiguredError();
}

/** Helper for callers that own a pending submission. */
export function makeRequestIdempotencyKey(): string {
  return newIdempotencyKey();
}
