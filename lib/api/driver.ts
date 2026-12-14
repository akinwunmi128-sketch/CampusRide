import {
  isLiveBackendConfigured,
  notConfiguredError,
  syncServerClock,
} from "./client";
import { emptySummaries } from "@/lib/constants";
import type {
  CreateAssignmentResponse,
  DriverDashboardResponse,
  DriverLoginResponse,
  PickupPointId,
} from "@/types/api";

/**
 * Driver adapter — PRD 14.2.
 *
 * INTEGRATION POINT: bind these functions to Convex queries/actions. Session
 * cookies stay httpOnly; no token ever reaches this module.
 */

export interface DriverLoginInput {
  email: string;
  password: string;
}

export interface AcceptAssignmentInput {
  pointId: PickupPointId;
  idempotencyKey: string;
}

export interface AssignmentActionInput {
  assignmentId: string;
  idempotencyKey: string;
}

export interface CompletePickupInput extends AssignmentActionInput {
  /** Guards against confirming pickup after a partial expiry. */
  expectedReservedCount: number;
}

export async function driverLogin(
  input: DriverLoginInput,
): Promise<DriverLoginResponse> {
  void input;

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}

export async function endDriverSession(): Promise<void> {
  if (!isLiveBackendConfigured()) return;
  throw notConfiguredError();
}

export async function getDriverDashboard(): Promise<DriverDashboardResponse> {
  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return {
      summaries: emptySummaries(),
      assignment: null,
      recommendation: null,
      serverTime,
    };
  }

  throw notConfiguredError();
}

export async function acceptAssignment(
  input: AcceptAssignmentInput,
): Promise<CreateAssignmentResponse> {
  if (!input.idempotencyKey) {
    throw new Error("acceptAssignment requires an idempotency key");
  }

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}

export async function markEnRoute(
  input: AssignmentActionInput,
): Promise<CreateAssignmentResponse> {
  if (!input.idempotencyKey) {
    throw new Error("markEnRoute requires an idempotency key");
  }

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}

export async function completePickup(
  input: CompletePickupInput,
): Promise<CreateAssignmentResponse> {
  if (!input.idempotencyKey) {
    throw new Error("completePickup requires an idempotency key");
  }

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}

export async function cancelAssignment(
  input: AssignmentActionInput,
): Promise<CreateAssignmentResponse> {
  if (!input.idempotencyKey) {
    throw new Error("cancelAssignment requires an idempotency key");
  }

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}
