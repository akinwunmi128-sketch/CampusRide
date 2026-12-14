"use client";

import { useEffect, useRef, useState } from "react";
import { useRealtime } from "@/lib/realtime/provider";
import { toApiError } from "@/lib/api/client";
import { getLocationSummaries, getMeRequest } from "@/lib/api/student";
import { getDriverDashboard } from "@/lib/api/driver";
import {
  getAdminActivity,
  getAdminAssignments,
  getAdminDrivers,
  getAdminOverview,
  getAdminRequests,
} from "@/lib/api/admin";
import { emptySummaries, RECEIPT_KEY } from "@/lib/constants";
import { clearReceipt } from "@/lib/device/receipt";
import { useReceipt } from "@/hooks/use-receipt";
import type {
  ActivityEvent,
  AdminActivityQuery,
  AdminAssignmentRow,
  AdminAssignmentsQuery,
  AdminDriverRow,
  AdminDriversQuery,
  AdminOverviewResponse,
  AdminRequestRow,
  AdminRequestsQuery,
  ApiError,
  DriverDashboardResponse,
  LocationSummary,
  MeResponse,
  Paginated,
} from "@/types/api";

const EPOCH = new Date(0).toISOString();

export interface QueryState<T> {
  data: T;
  loading: boolean;
  error: ApiError | null;
  refresh: () => void;
}

/**
 * Minimal async query hook for the adapter layer.
 *
 * This is deliberately not a data-fetching library: once Convex is wired up,
 * `useQuery` replaces it and the screen components stay unchanged. It preserves
 * the last good payload while a refresh is in flight and normalises errors.
 */
function useAsyncData<T>(
  key: string,
  load: () => Promise<T>,
  fallback: T,
): QueryState<T> {
  const { revision } = useRealtime();
  const loadRef = useRef(load);
  loadRef.current = load;
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;
  const lastKeyRef = useRef(key);
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<Omit<QueryState<T>, "refresh">>({
    data: fallback,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const keyChanged = lastKeyRef.current !== key;
    lastKeyRef.current = key;
    let active = true;

    setState((previous) =>
      keyChanged
        ? { data: fallbackRef.current, loading: true, error: null }
        : { data: previous.data, loading: previous.loading, error: null },
    );

    loadRef.current().then(
      (data) => {
        if (!active) return;
        setState({ data, loading: false, error: null });
      },
      (error: unknown) => {
        if (!active) return;
        setState({
          data: fallbackRef.current,
          loading: false,
          error: toApiError(error),
        });
      },
    );

    return () => {
      active = false;
    };
  }, [key, tick, revision]);

  return {
    ...state,
    refresh: () => setTick((value) => value + 1),
  };
}

/* -------------------------------------------------------------------------- */
/* Student                                                                    */
/* -------------------------------------------------------------------------- */

const EMPTY_ME: MeResponse = { state: "none", serverTime: EPOCH };

export function useStudentMe(): QueryState<MeResponse> {
  const receipt = useReceipt();
  const query = useAsyncData<MeResponse>(
    `student:me:${receipt?.requestId ?? "none"}`,
    () => getMeRequest(receipt),
    EMPTY_ME,
  );

  useEffect(() => {
    if (
      !query.loading &&
      !query.error &&
      query.data.state === "none" &&
      receipt
    ) {
      // Server response wins (PRD 15.1 item 4): drop a stale receipt.
      clearReceipt();
    }
  }, [query.loading, query.error, query.data, receipt]);

  return query;
}

export function useLocationSummaries(): QueryState<LocationSummary[]> {
  return useAsyncData<LocationSummary[]>(
    "locations",
    getLocationSummaries,
    emptySummaries(),
  );
}

/* -------------------------------------------------------------------------- */
/* Driver                                                                     */
/* -------------------------------------------------------------------------- */

const EMPTY_DASHBOARD: DriverDashboardResponse = {
  summaries: emptySummaries(),
  assignment: null,
  recommendation: null,
  serverTime: EPOCH,
};

export function useDriverDashboard(): QueryState<DriverDashboardResponse> {
  return useAsyncData<DriverDashboardResponse>(
    "driver:me",
    getDriverDashboard,
    EMPTY_DASHBOARD,
  );
}

/* -------------------------------------------------------------------------- */
/* Admin                                                                      */
/* -------------------------------------------------------------------------- */

const EMPTY_OVERVIEW: AdminOverviewResponse = {
  stats: {
    waiting: 0,
    reserved: 0,
    enRoute: 0,
    pickupsToday: 0,
    expiredToday: 0,
    activeDrivers: 0,
  },
  summaries: emptySummaries(),
  liveAssignments: [],
  recentActivity: [],
  serverTime: EPOCH,
};

export function useAdminOverview(): QueryState<AdminOverviewResponse> {
  return useAsyncData<AdminOverviewResponse>(
    "admin:overview",
    getAdminOverview,
    EMPTY_OVERVIEW,
  );
}

function emptyPage<T>(): Paginated<T> {
  return { items: [], nextCursor: null, serverTime: EPOCH };
}

export function useAdminRequests(
  query: AdminRequestsQuery,
): QueryState<Paginated<AdminRequestRow>> {
  return useAsyncData<Paginated<AdminRequestRow>>(
    `admin:requests:${JSON.stringify(query)}`,
    () => getAdminRequests(query),
    emptyPage<AdminRequestRow>(),
  );
}

export function useAdminAssignments(
  query: AdminAssignmentsQuery,
): QueryState<Paginated<AdminAssignmentRow>> {
  return useAsyncData<Paginated<AdminAssignmentRow>>(
    `admin:assignments:${JSON.stringify(query)}`,
    () => getAdminAssignments(query),
    emptyPage<AdminAssignmentRow>(),
  );
}

export function useAdminDrivers(
  query: AdminDriversQuery,
): QueryState<Paginated<AdminDriverRow>> {
  return useAsyncData<Paginated<AdminDriverRow>>(
    `admin:drivers:${JSON.stringify(query)}`,
    () => getAdminDrivers(query),
    emptyPage<AdminDriverRow>(),
  );
}

export function useAdminActivity(
  query: AdminActivityQuery,
): QueryState<Paginated<ActivityEvent>> {
  return useAsyncData<Paginated<ActivityEvent>>(
    `admin:activity:${JSON.stringify(query)}`,
    () => getAdminActivity(query),
    emptyPage<ActivityEvent>(),
  );
}

/** Re-export the receipt key so tests and dev tools reference one constant. */
export { RECEIPT_KEY };
