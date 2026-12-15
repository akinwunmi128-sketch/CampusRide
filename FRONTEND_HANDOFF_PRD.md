# CampusRide Network — Frontend Handoff PRD

**Status:** Frontend complete, backend not connected.
**Scope:** Next.js 16 App Router frontend for the LASU Epe campus tricycle pilot.
**Audience:** The engineer who will implement the Convex backend and wire the adapters.

This document is the contract between the shipped UI and the backend that will
replace its stubs. It describes what already exists, the business rules the
backend must enforce, the exact data shapes the UI expects, and the step-by-step
integration path. Where this document and the original
`CampusRide_Frontend_Technical_PRD.md` differ, this document wins for the
frontend handoff because it reflects the code that was actually built.

---

## 1. Project overview

### 1.1 What this is

CampusRide is a live coordination layer for tricycle rides at LASU Epe Campus.
Students submit one anonymous request from one of three fixed pickup points.
Drivers see aggregate demand, accept a trip that reserves four passengers, mark
themselves on the way, and confirm pickup. Administrators monitor the queue and
manage driver access.

There is **no student account, no phone number, and no passenger identity** in
the product. The student side is device-scoped. Drivers and administrators are
the only authenticated roles.

### 1.2 Current status

| Area | State |
| --- | --- |
| Design system and all screens | Complete |
| Student request, status, help flows | Complete UI, stub adapter |
| Driver login, dashboard, trip actions | Complete UI, stub adapter |
| Admin login, overview, requests, assignments, drivers, activity | Complete UI, stub adapter |
| Realtime provider | Boundary in place, no subscription yet |
| Route protection | Cookie shell in place, disabled until configured |
| Convex schema/functions | **Not created** — this document specifies them |
| Demo data, seeded records, mock credentials, simulated `localStorage` DB | **Removed** |

The app builds and runs with **zero backend configuration**. With
`NEXT_PUBLIC_CONVEX_URL` unset:

- every query adapter returns an empty, server-shaped default;
- every mutation adapter throws `NOT_CONFIGURED`;
- screens render their real empty/loading/error states, not fake data;
- a top banner states that the live service is not connected.

Once `NEXT_PUBLIC_CONVEX_URL` is set, adapters intentionally fail loudly until
they are bound to generated Convex functions. This prevents a half-wired build
from silently showing empty data while pretending to be live.

### 1.3 Stack and conventions

- **Next.js 16.5.1**, App Router, React 19, TypeScript strict.
- Plain CSS design system in `app/globals.css`; no Tailwind or component library.
- Server route protection uses Next.js 16's `proxy.ts` convention (the file
  formerly known as `middleware.ts`). Do not add `middleware.ts`.
- No state library. Data access goes through `hooks/use-api.ts`, which is a thin
  async-query wrapper that will be replaced by Convex `useQuery`.
- All UI copy is written for students, drivers, and administrators — never for
  developers. Integration errors are mapped to safe user-facing messages.

### 1.4 Routes

Thirteen routes ship in the standalone build:

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Student landing, pickup-point choice, request card, demand preview | Public |
| `/status` | Student's current request, cooldown, or empty state | Public (device-scoped) |
| `/help` | How it works, pickup points, fair-use rules, privacy | Public |
| `/driver/login` | Driver sign-in | Public |
| `/driver` | Driver dashboard: demand, recommendation, active assignment | Driver |
| `/admin/login` | Administrator sign-in | Public |
| `/admin` | Operations overview | Admin |
| `/admin/requests` | Request log with filters and search | Admin |
| `/admin/assignments` | Assignment log with force-cancel | Admin |
| `/admin/drivers` | Driver account management | Admin |
| `/admin/activity` | Activity log with actor filter | Admin |
| `/_not-found` | Framework not-found | Public |
| `not-found` | Styled not-found page | Public |

---

## 2. Architecture and boundaries

### 2.1 Module map

```
app/                        Pages and layouts only. No backend imports.
components/                 Presentation. No backend imports.
hooks/
  use-api.ts                Async query hooks. THE ONLY place pages read data.
  use-clock.ts              Server-offset clock + hydration helper.
  use-receipt.ts            Reads the non-sensitive request receipt.
lib/
  api/
    client.ts               Error normalization, clock sync, idempotency keys.
    student.ts              Student operations (stub → Convex).
    driver.ts               Driver operations (stub → Convex).
    admin.ts                Admin operations (stub → Convex).
  realtime/
    channels.ts             Channel names and payload types.
    provider.tsx            ConvexClientProvider boundary + preview banner.
  auth/
    session.ts              Session cookie names, readable display hint.
  device/receipt.ts         The only persisted client value.
  constants.ts              Pickup points, limits, empty aggregates.
  format.ts                 Dates, durations, pluralisation, class names.
types/api.ts                Single source of truth for every exchanged shape.
proxy.ts                    Server-side route protection shell.
.env.example                Environment contract.
```

**Hard rule:** no page or component imports `convex/react` or generated Convex
code. All backend access goes through `lib/api/*`, `lib/realtime/*`, and
`hooks/use-api.ts`. When Convex lands, only those files change.

### 2.2 Why adapters

The UI was built and reviewed without a backend. Keeping the boundary explicit:

- lets the backend be implemented in parallel without touching screens;
- keeps generated Convex types out of presentation code;
- makes it obvious which operations still need a server implementation;
- allows the same UI to render honest empty states in preview deployments.

### 2.3 Data flow

```
page/component
   → hooks/use-api.ts
      → lib/api/{student,driver,admin}.ts
         → Convex query/mutation (future)
            → domain rules + database
      ← typed response (types/api.ts)
   ← { data, loading, error, refresh }
```

Realtime follows the same boundary: `lib/realtime/provider.tsx` will own the
Convex client and expose typed channel subscriptions. UI components subscribe
through the provider, never through an imported Convex hook.

---

## 3. Authoritative business rules

These rules are **server-enforced**. The frontend may show countdowns and
disable buttons, but it must never be the reason a rule holds.

### 3.1 Pickup points

Exactly three, fixed for the pilot:

| ID | Display name | Landmark |
| --- | --- | --- |
| `uphill` | Uphill / Main Gate | Main entrance area |
| `downhill` | Downhill | Beside the downhill park |
| `agric` | Agric | Agric road pickup |

`PickupPointId` is a closed union: `'uphill' | 'downhill' | 'agric'`. Reject any
other value with `VALIDATION`.

### 3.2 One request per device every 30 minutes

- A request is scoped to an anonymous device identity (httpOnly cookie).
- `retryAt = createdAt + 30 minutes`, computed by the server.
- The cooldown applies **even after an early pickup** and after cancellation.
- While a request is active, a second submission returns
  `ACTIVE_REQUEST_EXISTS`.
- After the request closes but before `retryAt`, a submission returns
  `DEVICE_COOLDOWN` with `retryAt`.
- A rapid burst of submissions may return `RATE_LIMITED`.

### 3.3 Request expiry — 10 minutes

- Every request expires 10 minutes after `createdAt`.
- Expiry is enforced by a **Convex scheduled function**, not a client timer.
  When it fires, the request becomes `expired`, is removed from available
  counts, and its assignment (if any) loses that reserved passenger.
- A request that is already `picked_up` is not expired retroactively; it simply
  remains in cooldown until `retryAt`.
- `expiresAt` is 10 minutes after submission. `retryAt` is 30 minutes after submission.

### 3.4 Atomic four-passenger reservation

Accepting a trip reserves the **four oldest waiting requests** at the chosen
point in a single Convex mutation/transaction.

- If fewer than four eligible requests remain, the mutation fails with
  `NO_ELIGIBLE_PASSENGERS`. The UI's recommendation threshold is four for this
  reason.
- A driver may hold at most one active assignment. A second accept returns
  `ASSIGNMENT_CONFLICT`.
- Reserved requests cannot be accepted by another driver.
- Cancelling or force-cancelling an assignment returns every still-live reserved
  request to `waiting`, keeping its original `createdAt` and `expiresAt`.
- If reserved requests expire while held, `reservedCount` can fall below
  `initialReservedCount`. The driver sees the reduced count and may confirm
  pickup for the remaining passengers. If all expire, the assignment is
  auto-cancelled.

### 3.5 Recommendation

A point is recommendation-eligible when it has at least **four** waiting,
unexpired, unreserved requests. `LocationSummary.recommendationEligible` is
computed by the server from live data; it is never stored as truth.

Sort eligible points by `available` descending, then `oldestWaitSeconds`
descending. The frontend may locally hide a dismissed recommendation for two
minutes, but the server recommendation remains authoritative for new clients.

### 3.6 State machines

**Request**

```
waiting ──accept──▶ reserved ──pickup──▶ picked_up
   │                   │
   │                   ├──cancel/force-cancel──▶ waiting   (released)
   │                   └──reserved request expires──▶ expired
   └──10 min expiry──▶ expired
```

`cancelled` exists for explicitly voided requests (for example, an
administrative correction). Normal expiry uses `expired`.

**Assignment**

```
accepted ──markEnRoute──▶ en_route ──completePickup──▶ completed
    │                         │
    └────cancel───────────────┴──▶ cancelled
    └──all reserved expire────────▶ auto_cancelled
```

Allowed transitions are strictly forward except cancellation:

- `accepted → en_route → completed`
- `accepted | en_route → cancelled`
- `accepted | en_route → auto_cancelled` (system only)

Any other transition returns `ASSIGNMENT_STATE_INVALID`. Unknown IDs return
`ASSIGNMENT_NOT_FOUND`.

### 3.7 Visibility

- Students can read only their own request.
- Drivers see aggregate counts, their own assignment, and reserved-count
  numbers. They never see passenger identity.
- Administrators see request/assignment metadata and driver account details.
- No endpoint returns a student name, phone number, or contact detail, because
  none is collected.

---

## 4. Frontend contract (`types/api.ts`)

`types/api.ts` is authoritative. The backend must return these exact shapes.
Timestamps crossing the boundary are ISO-8601 strings; Convex may store epoch
milliseconds internally and convert at the edge.

### 4.1 Core unions

```ts
type PickupPointId = 'uphill' | 'downhill' | 'agric';

type RequestStatus =
  | 'waiting' | 'reserved' | 'picked_up' | 'expired' | 'cancelled';

type AssignmentStatus =
  | 'accepted' | 'en_route' | 'completed' | 'cancelled' | 'auto_cancelled';

type StudentAssignmentStatus = 'accepted' | 'en_route' | 'completed' | null;
```

### 4.2 Read models

```ts
interface LocationSummary {
  pointId: PickupPointId;
  available: number;          // waiting, unexpired, unreserved
  reserved: number;           // held by active assignments
  enRouteDrivers: number;     // drivers heading to this point
  oldestWaitSeconds: number | null;
  recommendationEligible: boolean; // available >= 4
  updatedAt: string;
}

interface StudentRequestView {
  id: string;
  pointId: PickupPointId;
  status: RequestStatus;
  createdAt: string;
  expiresAt: string;
  retryAt: string;            // createdAt + 30 minutes
  assignmentStatus: StudentAssignmentStatus;
}

interface DriverAssignmentView {
  id: string;
  pointId: PickupPointId;
  status: AssignmentStatus;
  reservedCount: number;      // may fall below initialReservedCount
  initialReservedCount: number; // 4 under current rules
  acceptedAt: string;
  enRouteAt: string | null;
  closedAt: string | null;
}

interface Recommendation {
  pointId: PickupPointId;
  available: number;
  oldestWaitSeconds: number;
}

interface Session {
  role: 'student' | 'driver' | 'admin';
  expiresAt: string;
  subjectId?: string;
}
```

### 4.3 Student responses

```ts
type MeResponse =
  | { state: 'none'; serverTime: string }
  | {
      state: 'active';
      request: StudentRequestView;
      summary: LocationSummary;
      serverTime: string;
    }
  | {
      state: 'cooldown';
      retryAt: string;
      lastRequest: Pick<
        StudentRequestView,
        'pointId' | 'status' | 'createdAt'
      >;
      serverTime: string;
    };

interface CreateRequestResponse {
  request: StudentRequestView;
  summary: LocationSummary;
  serverTime: string;
}
```

### 4.4 Driver responses

```ts
interface DriverProfile { id: string; name: string; email: string }

interface DriverLoginResponse {
  driver: DriverProfile;
  session: Session;
  serverTime: string;
}

interface DriverDashboardResponse {
  summaries: LocationSummary[];
  assignment: DriverAssignmentView | null;
  recommendation: Recommendation | null;
  serverTime: string;
}

interface CreateAssignmentResponse {
  assignment: DriverAssignmentView;
  serverTime: string;
}
```

### 4.5 Admin responses

```ts
interface AdminProfile { id: string; name: string; email: string }

interface AdminStats {
  waiting: number;
  reserved: number;
  enRoute: number;
  pickupsToday: number;
  expiredToday: number;
  activeDrivers: number;
}

interface AdminOverviewResponse {
  stats: AdminStats;
  summaries: LocationSummary[];
  liveAssignments: AdminAssignmentRow[];
  recentActivity: ActivityEvent[];
  serverTime: string;
}

interface AdminDriverRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  active: boolean;
  onTrip: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

interface AdminRequestRow {
  id: string;
  pointId: PickupPointId;
  status: RequestStatus;
  createdAt: string;
  expiresAt: string;
  assignmentId: string | null;
}

interface AdminAssignmentRow extends DriverAssignmentView {
  driverId: string;
  driverName: string;
  driverPhone: string;
}

interface ActivityEvent {
  id: string;
  actor: 'student' | 'driver' | 'admin' | 'system';
  action: string;   // stable machine key, e.g. 'request.created'
  message: string;  // pre-composed, no PII
  pointId: PickupPointId | null;
  at: string;
}

interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
  serverTime: string;
}
```

All list queries return `Paginated<T>`. Do not return bare arrays; the UI uses
`nextCursor` for incremental loading.

### 4.6 Errors

Every failure crosses the boundary as a normalized `ApiError`:

```ts
interface ApiError {
  code: ApiErrorCode;
  message: string;    // safe to display after UI copy mapping
  retryAt?: string;   // required for DEVICE_COOLDOWN
  requestId?: string; // support reference, never PII
}
```

| Code | Meaning | Typical status |
| --- | --- | --- |
| `DEVICE_COOLDOWN` | Device is inside its 30-minute window | 409 |
| `ACTIVE_REQUEST_EXISTS` | Device already has a live request | 409 |
| `RATE_LIMITED` | Too many submissions in a short period | 429 |
| `ASSIGNMENT_CONFLICT` | Driver already holds an active assignment | 409 |
| `NO_ELIGIBLE_PASSENGERS` | Fewer than four eligible requests remain | 409 |
| `ASSIGNMENT_STATE_INVALID` | Transition not allowed from current state | 409 |
| `ASSIGNMENT_NOT_FOUND` | Assignment ID does not exist | 404 |
| `UNAUTHORIZED` | Missing or expired session | 401 |
| `FORBIDDEN` | Session lacks the role | 403 |
| `VALIDATION` | Malformed input | 400 |
| `NETWORK` | Transport failure (client-side normalization) | — |
| `SERVER` | Unexpected server failure | 500 |
| `UNKNOWN` | Unclassified failure | — |
| `INVALID_CREDENTIALS` | Generic login failure | 401 |
| `DRIVER_INACTIVE` | Deactivated driver attempted login | 403 |
| `NOT_CONFIGURED` | Frontend stub, no deployment URL | — |

Frontend-only codes (`NETWORK`, `UNKNOWN`, `NOT_CONFIGURED`) never need to be
thrown by Convex. `INVALID_CREDENTIALS` and `DRIVER_INACTIVE` should be thrown by
the login action.

---

## 5. Convex implementation contract

The backend lives in a `convex/` directory added at the repo root. The frontend
does not import it until the wiring step, and even then only through
`lib/api/*` and `lib/realtime/*`.

### 5.1 Suggested schema

```ts
// convex/schema.ts
import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const pointId = v.union(
  v.literal('uphill'),
  v.literal('downhill'),
  v.literal('agric'),
);

export default defineSchema({
  devices: defineTable({
    tokenHash: v.string(),   // hash of the httpOnly device cookie
    createdAt: v.number(),
    lastSeenAt: v.number(),
    lastRequestAt: v.optional(v.number()),
  }).index('by_token', ['tokenHash']),

  requests: defineTable({
    deviceId: v.id('devices'),
    pointId,
    status: v.union(
      v.literal('waiting'),
      v.literal('reserved'),
      v.literal('picked_up'),
      v.literal('expired'),
      v.literal('cancelled'),
    ),
    createdAt: v.number(),
    expiresAt: v.number(),
    retryAt: v.number(),
    assignmentId: v.optional(v.id('assignments')),
    closedAt: v.optional(v.number()),
    idempotencyKey: v.string(),
  })
    .index('by_status_point_created', ['status', 'pointId', 'createdAt'])
    .index('by_device', ['deviceId'])
    .index('by_assignment', ['assignmentId'])
    .index('by_idempotency', ['idempotencyKey']),

  drivers: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    passwordHash: v.string(),
    active: v.boolean(),
    createdAt: v.number(),
    lastLoginAt: v.optional(v.number()),
  }).index('by_email', ['email']),

  assignments: defineTable({
    driverId: v.id('drivers'),
    pointId,
    status: v.union(
      v.literal('accepted'),
      v.literal('en_route'),
      v.literal('completed'),
      v.literal('cancelled'),
      v.literal('auto_cancelled'),
    ),
    initialReservedCount: v.number(),
    reservedRequestIds: v.array(v.id('requests')),
    acceptedAt: v.number(),
    enRouteAt: v.optional(v.number()),
    closedAt: v.optional(v.number()),
    cancelReason: v.optional(v.string()),
    cancelledBy: v.optional(
      v.union(v.literal('driver'), v.literal('admin'), v.literal('system')),
    ),
    idempotencyKey: v.string(),
  })
    .index('by_driver_status', ['driverId', 'status'])
    .index('by_status_acceptedAt', ['status', 'acceptedAt'])
    .index('by_idempotency', ['idempotencyKey']),

  events: defineTable({
    actor: v.union(
      v.literal('student'),
      v.literal('driver'),
      v.literal('admin'),
      v.literal('system'),
    ),
    action: v.string(),
    message: v.string(),
    pointId: v.optional(pointId),
    at: v.number(),
    subjectId: v.optional(v.string()),
  }).index('by_at', ['at']),

  idempotencyKeys: defineTable({
    scope: v.string(),          // e.g. 'student.createRequest'
    key: v.string(),
    subjectId: v.string(),
    resultJson: v.string(),
    createdAt: v.number(),
  }).index('by_scope_key', ['scope', 'key']),
});
```

**Notes**

- Never store a readable device token; store its hash.
- `expiresAt` and `retryAt` are both `createdAt + 1_800_000` ms under current
  rules. Index `requests` by `status` and `expiresAt` if expiry sweeps need it.
- `assignment.reservedRequestIds` is the reservation set. `reservedCount` in the
  API is derived from requests that are still `reserved` and unexpired.
- `events.message` must be composed server-side without passenger identity.

### 5.2 Device identity

The student device cookie is set by a Convex HTTP action or a Next route handler
during the first API interaction. Requirements:

- httpOnly, `SameSite=Lax`, `Secure` in production, path `/`, long-lived.
- Payload is a random 128-bit token; only a hash is stored.
- `GET /me/request` must work after reload and after `localStorage` is cleared.
- The frontend's readable receipt is a hint only, never an identity.

### 5.3 Queries

| Public function | Returns | Notes |
| --- | --- | --- |
| `student.getMeRequest` | `MeResponse` | Reads device from cookie, expires stale requests before answering, computes summary. |
| `student.getLocationSummaries` | `{ summaries, serverTime }` | Public aggregate for the landing page. |
| `driver.dashboard` | `DriverDashboardResponse` | Requires driver session; includes the driver's active assignment and recommendation. |
| `admin.overview` | `AdminOverviewResponse` | Requires admin session. |
| `admin.requests` | `Paginated<AdminRequestRow>` | Filters: `pointId`, `status`, `from`, `to`, `q`, `cursor`. |
| `admin.assignments` | `Paginated<AdminAssignmentRow>` | Filters: `pointId`, `status`, `driverId`, `cursor`. |
| `admin.drivers` | `Paginated<AdminDriverRow>` | Filters: `q`, `status`, `cursor`. |
| `admin.activity` | `Paginated<ActivityEvent>` | Filters: `actor`, `pointId`, `from`, `to`, `cursor`. |

Every query result includes `serverTime`. For public queries, compute summaries
on read; do not cache stale counts.

### 5.4 Mutations and actions

| Public function | Input | Returns / errors |
| --- | --- | --- |
| `student.createRequest` | `{ pointId, idempotencyKey }` | `CreateRequestResponse`; `DEVICE_COOLDOWN`, `ACTIVE_REQUEST_EXISTS`, `RATE_LIMITED`, `VALIDATION` |
| `driver.login` | action: `{ email, password }` | `DriverLoginResponse`; sets httpOnly session cookie; `INVALID_CREDENTIALS`, `DRIVER_INACTIVE` |
| `driver.logout` | `{}` | `{ serverTime }`; clears cookie |
| `driver.acceptAssignment` | `{ pointId, idempotencyKey }` | `CreateAssignmentResponse`; `ASSIGNMENT_CONFLICT`, `NO_ELIGIBLE_PASSENGERS` |
| `driver.markEnRoute` | `{ assignmentId, idempotencyKey }` | `CreateAssignmentResponse`; `ASSIGNMENT_STATE_INVALID`, `ASSIGNMENT_NOT_FOUND` |
| `driver.completePickup` | `{ assignmentId, expectedReservedCount, idempotencyKey }` | `CreateAssignmentResponse`; `ASSIGNMENT_STATE_INVALID`, `ASSIGNMENT_NOT_FOUND` |
| `driver.cancelAssignment` | `{ assignmentId, idempotencyKey }` | `CreateAssignmentResponse`; `ASSIGNMENT_STATE_INVALID`, `ASSIGNMENT_NOT_FOUND` |
| `admin.login` | action: `{ email, password }` | `AdminLoginResponse`; sets httpOnly session cookie; `INVALID_CREDENTIALS` |
| `admin.logout` | `{}` | `{ serverTime }`; clears cookie |
| `admin.createDriver` | `{ name, email, phone, temporaryPassword, idempotencyKey }` | `AdminDriverRow`; `VALIDATION` |
| `admin.setDriverActive` | `{ driverId, active, idempotencyKey }` | `{ serverTime }`; `VALIDATION` |
| `admin.resetDriverPassword` | `{ driverId, idempotencyKey }` | `{ temporaryPassword, serverTime }` |
| `admin.forceCancelAssignment` | `{ assignmentId, reason, idempotencyKey }` | `{ serverTime }`; `ASSIGNMENT_STATE_INVALID`, `ASSIGNMENT_NOT_FOUND` |
| `internal.expireRequests` | `{}` | Internal mutation scheduled every minute; idempotent |
| `internal.expireReservedInAssignments` | `{}` | Recomputes counts and auto-cancels empty assignments |

### 5.5 Idempotency

All mutations take a client-generated UUID (`crypto.randomUUID()`), already
implemented in `lib/api/client.ts`. The backend must:

1. Look up `(scope, key)` in `idempotencyKeys`.
2. If a result exists **and** belongs to the same subject, return it unchanged.
3. If it exists for another subject, return `FORBIDDEN`.
4. Otherwise execute the mutation **and** write `(scope, key, subject, result)`
   in the same transaction.
5. Retain keys for at least 24 hours; prune on a scheduled job.

`createRequest` is additionally idempotent per device: a replay with a new key
while the first request is still active returns `ACTIVE_REQUEST_EXISTS`, not a
duplicate request.

### 5.6 Error transport

Throw `ConvexError` with a JSON payload that matches `ApiError`:

```ts
throw new ConvexError({
  code: 'DEVICE_COOLDOWN',
  message: 'You can request again once the 30-minute window ends.',
  retryAt: new Date(retryAt).toISOString(),
});
```

In `lib/api/client.ts`, extend `toApiError` to read
`error.data` when `error instanceof ConvexError` and preserve `code`,
`message`, `retryAt`, and `requestId`. Do not surface raw Convex messages.

### 5.7 Server time and clock skew

Every response carries `serverTime`. The frontend records the offset in
`syncServerClock()` and renders countdowns from `serverNow()`, so a wrong device
clock never produces a negative countdown. Keep this behaviour in every new
query, including paginated admin lists.

### 5.8 Realtime channels

Channel names are defined in `lib/realtime/channels.ts`:

```ts
'student:me'          → StudentMeSnapshot  { request, summary, serverTime }
'location:uphill'     → LocationSummary
'location:downhill'   → LocationSummary
'location:agric'      → LocationSummary
'driver:me'           → DriverMeSnapshot   { assignment, summaries, serverTime }
'admin:live'          → AdminLiveSnapshot  { overview }
```

Implementation guidance:

1. Install `convex` and create a client in `lib/realtime/provider.tsx`.
2. Wrap children in `ConvexProvider`.
3. Subscribe with `useQuery` inside small provider-internal hooks.
4. Publish full snapshots, not deltas. Convex reactivity already resolves
   ordering; the newest server snapshot wins.
5. Expose `status: 'connecting' | 'live' | 'reconnecting' | 'offline'` for the
   `LivePill`.
6. On reconnect, refetch the snapshot once before trusting pushed data.
7. Keep the `unconfigured` fallback so the standalone preview still works.

The student status page should subscribe to `student:me` and the relevant
`location:{pointId}` channel. The driver dashboard subscribes to `driver:me`.
Admin screens subscribe to `admin:live` plus paginated list queries.

### 5.9 Sessions and authorization

- The authoritative session is an httpOnly cookie named `campusride.session`.
- `campusride.session.hint` is a separate, readable cookie holding only
  `{ role, name, email? }` for immediate shell rendering. It is **never**
  trusted for authorization.
- `proxy.ts` redirects unauthenticated requests to the right login page and
  preserves a safe `next` value. It is currently disabled while no deployment
  URL exists; it enables automatically when `NEXT_PUBLIC_CONVEX_URL` is set.
- Every Convex query/mutation must re-check the session and role. Proxy is a UX
  optimization, not a security boundary.
- On session expiry, clear both cookies and redirect with
  "Your session ended. Sign in again."
- Login responses set the cookies. The frontend then writes the display hint.

### 5.10 Scheduled jobs

| Job | Cadence | Behaviour |
| --- | --- | --- |
| `internal.expireRequests` | 1 minute | Mark `waiting`/`reserved` requests past `expiresAt` as `expired`; release them from assignments; auto-cancel empty assignments; write one `system` event per sweep batch. |
| `internal.pruneIdempotencyKeys` | 1 hour | Delete keys older than 24 hours. |
| `internal.pruneActivity` | daily | Optional retention policy for the pilot. |

Use Convex scheduled functions (`ctx.scheduler.runAfter` from a cron entry
point). Do not rely on the browser being open.

---

## 6. Integration checklist

### 6.1 Backend

- [ ] Add `convex/` with `schema.ts`, `student.ts`, `driver.ts`, `admin.ts`,
      `internal.ts`, `crons.ts`, and `auth.ts` helpers.
- [ ] Implement the device cookie and hash lookup.
- [ ] Implement driver/admin password hashing (convex-auth or argon2 in an
      action). Never store plaintext.
- [ ] Implement the four-passenger reservation as one mutation with no awaits
      between reads and writes.
- [ ] Implement request expiry and assignment reconciliation as scheduled jobs.
- [ ] Implement idempotency for every mutation listed in §5.4.
- [ ] Throw `ConvexError({ code, message, retryAt?, requestId? })` for all
      expected failures.
- [ ] Return `serverTime` from every public query and mutation.
- [ ] Deploy to a dev deployment and generate types.

### 6.2 Frontend wiring

- [ ] `npm install convex`.
- [ ] Set `NEXT_PUBLIC_CONVEX_URL` in `.env.local`.
- [ ] In `lib/realtime/provider.tsx`, create `new ConvexReactClient(url)` and
      wrap children in `ConvexProvider`.
- [ ] Replace the stub bodies in `lib/api/student.ts` with `convex.query` /
      `convex.mutation` calls. Keep the exported signatures unchanged.
- [ ] Replace the stub bodies in `lib/api/driver.ts` and `lib/api/admin.ts`.
- [ ] Extend `toApiError` in `lib/api/client.ts` to read `ConvexError.data`.
- [ ] Replace `hooks/use-api.ts` implementations with `useQuery` where the page
      benefits from live updates. Keep `{ data, loading, error, refresh }` so
      screens do not change.
- [ ] Implement the channel subscriptions in the provider, or replace
      `useAsyncData` with per-channel `useQuery` hooks.
- [ ] Verify `proxy.ts` protection works once cookies are issued.
- [ ] Confirm the preview banner disappears only when the client is actually
      connected, not merely when the env var is present.

### 6.3 Verification before shipping

- [ ] `node_modules\.bin\tsc.cmd --noEmit` passes.
- [ ] `npm run build` passes with `NEXT_PUBLIC_CONVEX_URL` unset.
- [ ] `npm run build` passes with a dev URL set.
- [ ] Every route loads with zero console errors.
- [ ] Student flow: request → waiting → reserved → on the way → picked up →
      cooldown; reload recovers state; clearing `localStorage` recovers state.
- [ ] Cooldown survives an early pickup.
- [ ] Expiry happens with the tab closed.
- [ ] Two drivers racing for the same point: one wins, one receives
      `ASSIGNMENT_CONFLICT` or `NO_ELIGIBLE_PASSENGERS`; no double reservation.
- [ ] Partial expiry reduces the driver's count and pickup confirms the
      remainder.
- [ ] Driver deactivation blocks login immediately.
- [ ] Force-cancel releases passengers and logs the reason.
- [ ] Admin lists paginate and filters compose.
- [ ] Reconnect shows a paused/reconnecting state rather than frozen numbers.
- [ ] No screen displays passenger identity.

### 6.4 Deployment

**Vercel**

1. Import the repository.
2. Framework preset: Next.js. Build command: `npm run build`.
3. Add environment variable `NEXT_PUBLIC_CONVEX_URL` for Production, Preview,
   and Development.
4. Deploy. Confirm the preview banner is gone and the client connects.

**Convex**

1. Create the production deployment.
2. Run `npx convex deploy` with the production deploy key.
3. Set the frontend origin(s) in the deployment's allowed origins.
4. Ensure cookies are `Secure` and scoped to the production domain.
5. Add the scheduled jobs and confirm they run in production.

**Rollback**

Unset `NEXT_PUBLIC_CONVEX_URL` and redeploy. The frontend returns to empty
default states and read-only preview, with no data leaks or fake records.

---

## 7. Deliberate non-goals for this handoff

- No realtime client is implemented yet; only the provider/channel boundary.
- No Convex schema is committed; §5 is the specification to implement.
- No password reset email flow; administrators issue temporary passwords.
- No student accounts, notifications, payments, or GPS tracking.
- No demo data, seeded requests, or mock credentials. Preview builds show real
  empty states.
- No analytics or telemetry.

---

## 8. File reference

| File | Responsibility |
| --- | --- |
| `types/api.ts` | All exchanged types, errors, channels, receipt shape |
| `lib/api/client.ts` | `ApiRequestError`, code copy, clock sync, UUIDs |
| `lib/api/student.ts` | `getMeRequest`, `createRequest`, `getLocationSummaries` |
| `lib/api/driver.ts` | `driverLogin`, dashboard, accept, en route, pickup, cancel |
| `lib/api/admin.ts` | Admin login, lists, driver management, force-cancel |
| `lib/realtime/channels.ts` | Channel names, payloads, status union |
| `lib/realtime/provider.tsx` | Convex boundary, preview banner, toast host |
| `lib/auth/session.ts` | Cookie names, readable hint, login target |
| `lib/device/receipt.ts` | `campusride.activeRequest.v1` only |
| `hooks/use-api.ts` | Async query hooks used by every page |
| `hooks/use-clock.ts` | Server-offset ticking clock + hydration |
| `proxy.ts` | Route protection shell for `/driver/*` and `/admin/*` |
| `.env.example` | Environment variable contract |
