import { isLiveBackendConfigured, callRide, syncServerClock } from "./client";
import { emptySummaries } from "@/lib/constants";
import type {
  CreateAssignmentResponse,
  DriverDashboardResponse,
  DriverLoginResponse,
  PickupPointId,
} from "@/types/api";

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
    return {
      summaries: emptySummaries(),
      assignment: null,
      recommendation: null,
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
