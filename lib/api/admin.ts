import {
  isLiveBackendConfigured,
  newIdempotencyKey,
  notConfiguredError,
  callRide,
  syncServerClock,
} from "./client";
import { emptySummaries } from "../constants";
import {
  getDriverPayout,
  saveDriverPayoutFromCreateInput,
} from "./demo-driver-payout";
import { getSeedUserAnalytics } from "./demo-analytics";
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
  AdminUserAnalyticsResponse,
  CreateDriverInput,
  Paginated,
  ResetPasswordResponse,
} from "../../types/api";

/**
 * Admin adapter - PRD 14.3.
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

export async function getAdminUserAnalytics(
  rangeDays: 7 | 14 | 30 = 14,
): Promise<AdminUserAnalyticsResponse> {
  if (!isLiveBackendConfigured()) {
    const response = getSeedUserAnalytics(rangeDays);
    syncServerClock(response.serverTime);
    return response;
  }

  // Live Convex backend does not expose a user-analytics query yet (see convex/read.ts
  // and convex/admin.ts). Try a dedicated callRide op for forward-compatibility; if the
  // backend hasn't wired it yet, fall back to seeded demo data so the dashboard stays usable.
  try {
    const response = await callRide<AdminUserAnalyticsResponse>(
      "getAdminUserAnalytics",
      { rangeDays },
    );
    return response;
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "VALIDATION" || code === "NOT_CONFIGURED" || code === "SERVER") {
      const response = getSeedUserAnalytics(rangeDays);
      syncServerClock(response.serverTime);
      return response;
    }
    throw error;
  }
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
    const payout = getDriverPayout();
    const items: AdminDriverRow[] = payout
      ? [
          {
            id: payout.id,
            name: payout.name,
            email: payout.email,
            phone: "",
            active: true,
            onTrip: false,
            createdAt: serverTime,
            lastLoginAt: null,
            bankName: payout.bankName ?? null,
            accountNumber: payout.accountNumber ?? null,
            accountName: payout.accountName ?? null,
          },
        ]
      : [];
    return { items, nextCursor: null, serverTime };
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

  if (!isLiveBackendConfigured()) {
    // Demo/stub state: store the created driver's payout details in sessionStorage
    // so the driver dashboard can show them in the post-pickup modal pre-Convex.
    return saveDriverPayoutFromCreateInput(request.input);
  }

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

