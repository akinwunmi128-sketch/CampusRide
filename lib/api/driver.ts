import { isLiveBackendConfigured, callRide, syncServerClock } from "./client";
import { emptySummaries } from "@/lib/constants";
import {
  getDriverPayout,
  seedDemoDriverPayout,
} from "./demo-driver-payout";
import type {
  CreateAssignmentResponse,
  DriverDashboardResponse,
  DriverLoginResponse,
  PickupPointId,
} from "../../types/api";

/**
 * Driver adapter - PRD 14.2.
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
  expectedReservedCount: number;
}

export async function driverLogin(
  input: DriverLoginInput,
): Promise<DriverLoginResponse> {
  return callRide("driverLogin", input);
}

export async function endDriverSession(): Promise<void> {
  if (!isLiveBackendConfigured()) return;
  return callRide("endDriverSession");
}

export async function getDriverDashboard(): Promise<DriverDashboardResponse> {
  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    // Demo/stub state: seeded payout details make the post-pickup modal testable
    // before Convex is connected. Replace with Convex query result.
    const driver = getDriverPayout() ?? seedDemoDriverPayout();
    return {
      summaries: emptySummaries(),
      assignment: null,
      recommendation: null,
      driver,
      serverTime,
    };
  }

  return callRide("getDriverDashboard");
}

export async function acceptAssignment(
  input: AcceptAssignmentInput,
): Promise<CreateAssignmentResponse> {
  if (!input.idempotencyKey) {
    throw new Error("acceptAssignment requires an idempotency key");
  }

  return callRide("acceptAssignment", input);
}

export async function markEnRoute(
  input: AssignmentActionInput,
): Promise<CreateAssignmentResponse> {
  if (!input.idempotencyKey) {
    throw new Error("markEnRoute requires an idempotency key");
  }

  return callRide("markEnRoute", input);
}

export async function completePickup(
  input: CompletePickupInput,
): Promise<CreateAssignmentResponse> {
  if (!input.idempotencyKey) {
    throw new Error("completePickup requires an idempotency key");
  }

  return callRide("completePickup", input);
}

export async function cancelAssignment(
  input: AssignmentActionInput,
): Promise<CreateAssignmentResponse> {
  if (!input.idempotencyKey) {
    throw new Error("cancelAssignment requires an idempotency key");
  }

  return callRide("cancelAssignment", input);
}

export const ignoreRecommendation = (input: AcceptAssignmentInput) =>
  callRide("ignoreRecommendation", input);
export const setPresence = (visible: boolean) =>
  callRide("presence", { visible });
