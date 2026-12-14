import {
  isLiveBackendConfigured,
  newIdempotencyKey,
  callRide,
  identity,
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

  return callRide("getMeRequest");
}

export async function createRequest(
  input: CreateRequestInput,
): Promise<CreateRequestResponse> {
  if (!input.idempotencyKey) {
    throw new Error("createRequest requires an idempotency key");
  }

  await identity();
  return callRide("createRequest", input);
}

export async function getLocationSummaries(): Promise<LocationSummary[]> {
  if (!isLiveBackendConfigured()) {
    return emptySummaries();
  }

  return callRide("getLocationSummaries");
}

export function makeRequestIdempotencyKey(): string {
  return newIdempotencyKey();
}
