import {
  isLiveBackendConfigured,
  newIdempotencyKey,
  callRide,
  syncServerClock,
} from "./client";
import { emptySummaries } from "@/lib/constants";
import type {
  ActivityEvent,
  AdminActivityQuery,
  AdminAssignmentRow,
  AdminAssignmentsQuery,
  AdminDriverRow,
  AdminDriversQuery,
  AdminLoginResponse,
  AdminOverviewResponse,
  AdminRequestRow,
  AdminRequestsQuery,
  AdminStats,
  CreateDriverInput,
  Paginated,
  ResetPasswordResponse,
} from "@/types/api";

export interface AdminLoginInput {
  email: string;
  password: string;
}

const EMPTY_STATS: AdminStats = {
  waiting: 0,
  reserved: 0,
  enRoute: 0,
  pickupsToday: 0,
  expiredToday: 0,
  activeDrivers: 0,
};

export async function adminLogin(
  input: AdminLoginInput,
): Promise<AdminLoginResponse> {
  return callRide("adminLogin", input);
}

export async function endAdminSession(): Promise<void> {
  if (!isLiveBackendConfigured()) return;
  return callRide("endAdminSession");
}

export async function getAdminOverview(): Promise<AdminOverviewResponse> {
  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return {
      stats: { ...EMPTY_STATS },
      summaries: emptySummaries(),
      liveAssignments: [],
      recentActivity: [],
      serverTime,
    };
  }

  return callRide("getAdminOverview");
}

export async function getAdminRequests(
  query: AdminRequestsQuery,
): Promise<Paginated<AdminRequestRow>> {
  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return { items: [], nextCursor: null, serverTime };
  }

  return callRide("getAdminRequests", query);
}

export async function getAdminAssignments(
  query: AdminAssignmentsQuery,
): Promise<Paginated<AdminAssignmentRow>> {
  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return { items: [], nextCursor: null, serverTime };
  }

  return callRide("getAdminAssignments", query);
}

export async function getAdminDrivers(
  query: AdminDriversQuery,
): Promise<Paginated<AdminDriverRow>> {
  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return { items: [], nextCursor: null, serverTime };
  }

  return callRide("getAdminDrivers", query);
}

export async function getAdminActivity(
  query: AdminActivityQuery,
): Promise<Paginated<ActivityEvent>> {
  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return { items: [], nextCursor: null, serverTime };
  }

  return callRide("getAdminActivity", query);
}

/* -------------------------------------------------------------------------- */
/* Mutations                                                                  */
/* -------------------------------------------------------------------------- */

export interface CreateDriverRequest {
  input: CreateDriverInput;
  idempotencyKey?: string;
}

export async function createDriver(
  request: CreateDriverRequest,
): Promise<AdminDriverRow> {
  const key = request.idempotencyKey ?? newIdempotencyKey();

  return callRide("createDriver", { ...request.input, idempotencyKey: key });
}

export async function setDriverActive(
  driverId: string,
  active: boolean,
  idempotencyKey = newIdempotencyKey(),
): Promise<void> {
  return callRide("setDriverActive", { driverId, active, idempotencyKey });
}

export async function resetDriverPassword(
  driverId: string,
  idempotencyKey = newIdempotencyKey(),
): Promise<ResetPasswordResponse> {
  return callRide("resetDriverPassword", { driverId, idempotencyKey });
}

export async function forceCancelAssignment(
  assignmentId: string,
  reason: string,
  idempotencyKey = newIdempotencyKey(),
): Promise<void> {
  return callRide("forceCancelAssignment", {
    assignmentId,
    reason,
    idempotencyKey,
  });
}
