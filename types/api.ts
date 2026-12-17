/**
 * CampusRide Network – frontend/backend contract types.
 *
 * This file is the single source of truth for the shapes exchanged between the
 * UI and the Convex deployment that will replace the stubbed adapters in
 * `lib/api/`. It is intentionally backend-agnostic: no Convex imports, no
 * generated code. When Convex codegen lands, keep these types as the public
 * contract and map generated validator return types onto them.
 *
 * See `FRONTEND_HANDOFF_PRD.md` for the full operation-by-operation contract.
 */

export type PickupPointId = "uphill" | "downhill" | "agric";

export type RequestStatus =
  | "waiting"
  | "reserved"
  | "picked_up"
  | "expired"
  | "cancelled";

export type AssignmentStatus =
  | "accepted"
  | "en_route"
  | "completed"
  | "cancelled"
  | "auto_cancelled";

/** Assignment state as seen by a student. `null` means no assignment yet. */
export type StudentAssignmentStatus =
  | "accepted"
  | "en_route"
  | "completed"
  | null;

export type SessionRole = Session["role"];

export interface Session {
  role: "student" | "driver" | "admin";
  /** Issued by the backend; the httpOnly cookie remains authoritative. */
  expiresAt: string;
  subjectId?: string;
}

export type ActivityActor = "student" | "driver" | "admin" | "system";

/* -------------------------------------------------------------------------- */
/* Presentation constants                                                     */
/* -------------------------------------------------------------------------- */

export interface PickupPoint {
  id: PickupPointId;
  name: string;
  shortName: string;
  landmark: string;
  blurb: string;
}

/* -------------------------------------------------------------------------- */
/* Read models                                                                */
/* -------------------------------------------------------------------------- */

/** Aggregate demand at a point. Never contains passenger identities. */
export interface LocationSummary {
  pointId: PickupPointId;
  available: number;
  reserved: number;
  enRouteDrivers: number;
  oldestWaitSeconds: number | null;
  recommendationEligible: boolean;
  updatedAt: string;
}

/** The student's own request. Only ever returned for the calling device. */
export interface StudentRequestView {
  id: string;
  pointId: PickupPointId;
  status: RequestStatus;
  createdAt: string;
  expiresAt: string;
  /** createdAt + 20 minutes. Enforced by the server, not a client timer. */
  retryAt: string;
  assignmentStatus: StudentAssignmentStatus;
}

/** The driver's active assignment. Never contains passenger identities. */
export interface DriverAssignmentView {
  id: string;
  pointId: PickupPointId;
  status: AssignmentStatus;
  /** May be lower than `initialReservedCount` after partial expiry. */
  reservedCount: number;
  /** Always 4 for assignments created by the current rules. */
  initialReservedCount: number;
  acceptedAt: string;
  enRouteAt: string | null;
  closedAt: string | null;
}

/** Derived server-side from waiting requests; never persisted as truth. */
export interface Recommendation {
  pointId: PickupPointId;
  available: number;
  oldestWaitSeconds: number;
}

export interface DriverProfile {
  id: string;
  name: string;
  email: string;
  /** Driver payout account details (shown after pickup for passenger payment). */
  bankName?: string | null;
  accountNumber?: string | null;
  accountName?: string | null;
}

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
}

/** Row shape for the admin drivers table. */
export interface AdminDriverRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  active: boolean;
  onTrip: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  bankName?: string | null;
  accountNumber?: string | null;
  accountName?: string | null;
}

export interface AdminRequestRow {
  id: string;
  pointId: PickupPointId;
  status: RequestStatus;
  createdAt: string;
  expiresAt: string;
  assignmentId: string | null;
}

export interface AdminAssignmentRow extends DriverAssignmentView {
  driverId: string;
  driverName: string;
  driverPhone: string;
}

export interface ActivityEvent {
  id: string;
  actor: ActivityActor;
  /** Stable machine action, e.g. `request.created`, `pickup.completed`. */
  action: string;
  message: string;
  pointId: PickupPointId | null;
  at: string;
}

export interface AdminStats {
  waiting: number;
  reserved: number;
  enRoute: number;
  pickupsToday: number;
  expiredToday: number;
  activeDrivers: number;
}

export interface DailyUserStatPoint {
  /** ISO date (YYYY-MM-DD) for the day bucket. */
  date: string;
  activeUsers: number;
  rideRequests: number;
  completedTrips: number;
}

export interface AdminUserAnalyticsResponse extends ServerClock {
  days: DailyUserStatPoint[];
  todayUsers: number;
  sevenDayAverage: number;
  peakDay: { date: string; activeUsers: number } | null;
  dayOverDayChangePct: number;
}

/* -------------------------------------------------------------------------- */
/* Errors                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Normalized error codes. The UI maps these to copy; raw backend messages are
 * never rendered.
 *
 * Codes marked "extension" are part of this frontend contract but are not in
 * the original PRD list. They exist because login and preview mode need
 * explicit, non-misleading states.
 */
export type ApiErrorCode =
  | "DEVICE_COOLDOWN"
  | "ACTIVE_REQUEST_EXISTS"
  | "RATE_LIMITED"
  | "ASSIGNMENT_CONFLICT"
  | "NO_ELIGIBLE_PASSENGERS"
  | "ASSIGNMENT_STATE_INVALID"
  | "ASSIGNMENT_NOT_FOUND" // extension (PRD 12.4)
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "VALIDATION"
  | "NETWORK"
  | "SERVER"
  | "UNKNOWN" // extension (PRD 12.4)
  | "INVALID_CREDENTIALS" // extension: generic login failure
  | "DRIVER_INACTIVE" // extension: deactivated account
  | "NOT_CONFIGURED"; // extension: NEXT_PUBLIC_CONVEX_URL unset

export interface ApiError {
  code: ApiErrorCode;
  /** Safe to show after UI copy mapping. */
  message: string;
  /** ISO timestamp for DEVICE_COOLDOWN. */
  retryAt?: string;
  /** Support reference, never PII. */
  requestId?: string;
}

/* -------------------------------------------------------------------------- */
/* Request/response envelopes                                                 */
/* -------------------------------------------------------------------------- */

export interface ServerClock {
  serverTime: string;
}

export interface Paginated<T> extends ServerClock {
  items: T[];
  nextCursor: string | null;
}

export interface SessionResponse extends ServerClock {
  session: Session;
}

export type MeResponse =
  | ({ state: "none" } & ServerClock)
  | ({
      state: "active";
      request: StudentRequestView;
      summary: LocationSummary;
    } & ServerClock)
  | ({
      state: "cooldown";
      retryAt: string;
      lastRequest: Pick<
        StudentRequestView,
        "pointId" | "status" | "createdAt"
      >;
    } & ServerClock);

export interface CreateRequestResponse extends ServerClock {
  request: StudentRequestView;
  summary: LocationSummary;
}

export interface DriverLoginResponse extends ServerClock {
  driver: DriverProfile;
  session: Session;
}

export interface DriverDashboardResponse extends ServerClock {
  summaries: LocationSummary[];
  assignment: DriverAssignmentView | null;
  recommendation: Recommendation | null;
  /** The signed-in driver's payout account details for the active trip UI. */
  driver: DriverProfile | null;
}

export interface CreateAssignmentResponse extends ServerClock {
  assignment: DriverAssignmentView;
}

export interface AdminLoginResponse extends ServerClock {
  admin: AdminProfile;
  session: Session;
}

export interface AdminOverviewResponse extends ServerClock {
  stats: AdminStats;
  summaries: LocationSummary[];
  liveAssignments: AdminAssignmentRow[];
  recentActivity: ActivityEvent[];
}

export interface AdminRequestsQuery {
  pointId?: PickupPointId;
  status?: RequestStatus;
  from?: string;
  to?: string;
  /** Search by request reference. Extension to PRD 14.3. */
  q?: string;
  cursor?: string;
}

export interface AdminAssignmentsQuery {
  pointId?: PickupPointId;
  status?: AssignmentStatus;
  driverId?: string;
  cursor?: string;
}

export interface AdminDriversQuery {
  q?: string;
  status?: "active" | "inactive";
  cursor?: string;
}

export interface AdminActivityQuery {
  actor?: ActivityActor;
  pointId?: PickupPointId;
  from?: string;
  to?: string;
  cursor?: string;
}

export interface CreateDriverInput {
  name: string;
  email: string;
  phone: string;
  temporaryPassword: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface ResetPasswordResponse extends ServerClock {
  temporaryPassword: string;
}

/* -------------------------------------------------------------------------- */
/* Realtime channels (PRD 13.1)                                               */
/* -------------------------------------------------------------------------- */

export type StudentMeSnapshot = {
  request: StudentRequestView | null;
  summary: LocationSummary | null;
  serverTime: string;
};

export type DriverMeSnapshot = {
  assignment: DriverAssignmentView | null;
  summaries: LocationSummary[];
  serverTime: string;
};

export type AdminLiveSnapshot = {
  stats: AdminStats;
  serverTime: string;
};

/* -------------------------------------------------------------------------- */
/* Student receipt (PRD 15.1)                                                 */
/* -------------------------------------------------------------------------- */

/**
 * The only client-persisted value. Non-sensitive; server remains the source of
 * truth. Stored under `campusride.activeRequest.v1`.
 */
export interface RequestReceipt {
  requestId: string;
  pointId: PickupPointId;
  submittedAt: string;
  expiresAt: string;
}
