import {
  isLiveBackendConfigured,
  newIdempotencyKey,
  notConfiguredError,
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

/**
 * Admin adapter — PRD 14.3.
 *
 * INTEGRATION POINT: bind these functions to Convex queries/mutations. Every
 * list response must stay paginated ({ items, nextCursor, serverTime }).
 */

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
  void input;

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}

export async function endAdminSession(): Promise<void> {
  if (!isLiveBackendConfigured()) return;
  throw notConfiguredError();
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

  throw notConfiguredError();
}

export async function getAdminRequests(
  query: AdminRequestsQuery,
): Promise<Paginated<AdminRequestRow>> {
  void query;

  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return { items: [], nextCursor: null, serverTime };
  }

  throw notConfiguredError();
}

export async function getAdminAssignments(
  query: AdminAssignmentsQuery,
): Promise<Paginated<AdminAssignmentRow>> {
  void query;

  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return { items: [], nextCursor: null, serverTime };
  }

  throw notConfiguredError();
}

export async function getAdminDrivers(
  query: AdminDriversQuery,
): Promise<Paginated<AdminDriverRow>> {
  void query;

  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return { items: [], nextCursor: null, serverTime };
  }

  throw notConfiguredError();
}

export async function getAdminActivity(
  query: AdminActivityQuery,
): Promise<Paginated<ActivityEvent>> {
  void query;

  if (!isLiveBackendConfigured()) {
    const serverTime = new Date().toISOString();
    syncServerClock(serverTime);
    return { items: [], nextCursor: null, serverTime };
  }

  throw notConfiguredError();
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
  void key;

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}

export async function setDriverActive(
  driverId: string,
  active: boolean,
  idempotencyKey = newIdempotencyKey(),
): Promise<void> {
  void driverId;
  void active;
  void idempotencyKey;

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}

export async function resetDriverPassword(
  driverId: string,
  idempotencyKey = newIdempotencyKey(),
): Promise<ResetPasswordResponse> {
  void driverId;
  void idempotencyKey;

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}

export async function forceCancelAssignment(
  assignmentId: string,
  reason: string,
  idempotencyKey = newIdempotencyKey(),
): Promise<void> {
  void assignmentId;
  void reason;
  void idempotencyKey;

  if (!isLiveBackendConfigured()) {
    throw notConfiguredError();
  }

  throw notConfiguredError();
}
