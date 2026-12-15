# CampusRide Network — Frontend Technical PRD

**Document type:** Frontend Technical Product Requirements Document
**Product:** CampusRide Network — campus transportation communication & coordination system
**Beneficiaries:** Students and commercial tricycle drivers at LASU Epe Campus
**Owner:** Daniel Akinwunmi & Daniel Aledare (Frontend Lead: TBD)
**Status:** Draft v0.1 — for team review
**Last updated:** 13 December 2026
**Source:** `CampusRide_Network_Project_Proposal.pdf` (Daniel Akinwunmi & Daniel Aledare, Nov 2026)

---

## 1. Summary

CampusRide Network is a real-time web platform that shows where students are waiting for tricycles across three campus pickup points and helps drivers move to where demand is highest. Students submit a request without an account. Drivers log in to a dashboard, see live counts, accept recommendations, reserve four passengers, mark themselves on the way, and confirm pickup. Administrators monitor activity and manage driver accounts.

This document specifies the **frontend** required to deliver the Version 1 (MVP): routes, screens, component architecture, state and real-time behaviour, API contracts the UI depends on, accessibility, performance, testing, and acceptance criteria. Backend implementation details are owned by the backend PRD; where the backend stack is still undecided, this document defines a typed frontend contract that any backend must satisfy.

### 1.1 What the frontend must achieve

1. A student can submit a valid pickup request in **under 15 seconds** on a mid-range Android phone.
2. A student can always tell, at a glance: **where they requested**, **whether they are still waiting**, **whether a driver is coming**, and **when their request expires**.
3. A driver can see **accurate live demand at all three points** and accept a recommendation in **two taps or fewer**.
4. The UI never implies a passenger is reserved or picked up unless the server has confirmed it.
5. The platform is usable on low-end phones, in bright outdoor light, on unstable campus connectivity.

---

## 2. Background and problem

Passenger demand is uneven across the three pickup points: **Uphill/Main Gate**, **Downhill**, and **Agric**. One point becomes crowded while drivers wait at another. Drivers currently coordinate by phone, which depends on manual calls and accurate information.

The frontend replaces that uncertainty with a shared live view:

- Students declare their pickup point once and see local demand and driver status.
- Drivers see actual unassigned counts at all three points and a recommendation when a point has enough passengers.
- Admins see the queue, reservations, assignments, and driver activity.

The proposal is explicitly a starting point. This PRD resolves UX ambiguity with stated assumptions and flags product decisions that still need Daniel Akinwunmi & Daniel Aledare sign-off (Section 24).

---

## 3. Goals, success metrics, and non-goals

### 3.1 Goals

| Goal | Frontend outcome |
|---|---|
| Reduce uncertainty for students | One-tap request flow with a durable, reload-safe status screen |
| Help drivers find demand | Live counts for all points plus a clear recommendation card |
| Prevent double-booking | Server-confirmed reservations; conflict-safe accept UI |
| Support real-world pilot testing | Admin tooling, observable failures, resilient real-time updates |
| Work on campus conditions | Mobile-first, low-bandwidth, sunlight-readable, low-end-device friendly |

### 3.2 Success metrics (frontend-measurable)

| Metric | Target | Instrumentation |
|---|---|---|
| Student request completion rate (landing → submitted) | ≥ 90% of sessions that select a point | Analytics event |
| Median time to submit | ≤ 15 s | Client timestamps |
| Driver recommendation accept rate | ≥ 50% of eligible recommendations | Analytics event |
| Median time from recommendation shown to accepted | ≤ 30 s | Client timestamps |
| Client error rate (unhandled errors per session) | < 0.5% | Error tracker |
| Realtime reconnect success | ≥ 99% within 10 s | Connection events |
| Lighthouse mobile performance (student route) | ≥ 90 | CI audit |
| WCAG 2.1 AA violations on core flows | 0 critical/serious | axe + manual audit |

### 3.3 Non-goals for V1 frontend

- Driver self-registration, document upload, and verification (V2).
- Online payments.
- Maps, GPS, live vehicle tracking, or route navigation.
- Native iOS/Android apps.
- SMS/USSD or push notifications.
- Ratings, trip history for students, receipts.
- Advanced analytics dashboards and CSV exports beyond basic monitoring.
- Offline request submission (internet is required; offline mode is read-only).

---

## 4. Users and roles

| Role | Authentication | Primary device | Jobs to be done |
|---|---|---|---|
| **Student** | None. Anonymous, device-scoped session | Android phone, mobile browser | Declare pickup point, track request, know if a driver is coming |
| **Driver** | Email + password (admin-created account) | Android phone, mobile browser | See demand, accept recommendation, go en route, confirm pickup, cancel |
| **Administrator** | Email + password (Daniel Akinwunmi & Daniel Aledare developer) | Laptop/desktop, occasionally tablet | Monitor queue and assignments, manage driver accounts, investigate issues |

### 4.1 Role-based route access

- Student routes: public, no account.
- Driver routes: requires `driver` session; inactive drivers are denied.
- Admin routes: requires `admin` session.
- Authorization is enforced **server-side**. Client guards and redirects are UX only.

---

## 5. Scope

### 5.1 In scope (V1)

| Area | Included |
|---|---|
| Student | Pickup selection, request submission, active-request status, local waiting count, driver-on-way indicator, expiry/cooldown states, reload recovery |
| Driver | Login, live counts for 3 points, recommendation card, accept/ignore, active assignment panel, mark en route, confirm pickup, cancel assignment, disconnected/stale states |
| Admin | Login, live overview, request/assignment monitoring, driver list, create/deactivate/reactivate driver, password reset trigger, activity log |
| Shared | Responsive layout, accessibility, error boundaries, real-time reconnect, analytics, session expiry handling |

### 5.2 Out of scope (V1)

As listed in Section 3.3. Anything not explicitly listed in 5.1 is out of scope until approved.

---

## 6. Assumptions and dependencies

| # | Assumption / dependency | Impact if wrong |
|---|---|---|
| A1 | Backend provides real-time subscriptions for aggregate counts, own request, own assignment, and admin activity. | Fall back to 5–10 s polling behind the same hooks; UI copy changes to "refreshes every few seconds". |
| A2 | Backend enforces the one-request-per-device-per-30-minutes rule and four-passenger reservation atomically. | Frontend cannot guarantee fairness; must not fake it. Block release. |
| A3 | Backend returns server time with responses for clock-skew-safe countdowns. | Countdown drifts on devices with wrong clocks; degrade to "expires around HH:MM". |
| A4 | Three pickup points are fixed enums: `uphill`, `downhill`, `agric`. | Adding points requires frontend config and copy changes, but no layout redesign. |
| A5 | Driver accounts are created by admins; no self-service signup in V1. | Need signup + verification screens (V2). |
| A6 | Driver identity and phone number are **not** shown to students in V1. | Privacy review, data-contract change, and new student UI. |
| A7 | No geolocation permission is requested. | Privacy policy and UI change. |
| A8 | English-only UI in V1. | Copy and layout review for Yoruba/Pidgin localization. |
| A9 | Admin actions are low-frequency and desktop-first. | Mobile admin layouts need more work. |

### 6.1 Recommended frontend stack

The proposal suggests React/Next.js and Convex or Supabase. This PRD recommends a baseline but keeps the backend swappable:

| Concern | Recommendation | Notes |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Server components for shells, client components for live UI; easy hosting on Vercel |
| Styling | **Tailwind CSS** + CSS variables for tokens | Fast iteration, small CSS, consistent responsive behaviour |
| Components | **shadcn/ui** primitives (Radix) | Accessible dialogs, selects, toasts, forms |
| Server state | **TanStack Query** | Caching, retries, background refetch, mutation states |
| Forms/validation | **React Hook Form + Zod** | Shared schemas for client validation and API parsing |
| Real-time | Backend adapter (`Convex` or `Supabase Realtime`) behind `lib/realtime` | UI never imports the vendor SDK directly |
| Icons | Lucide | Tree-shakeable |
| Testing | Vitest + React Testing Library + MSW + Playwright | Unit, integration, E2E |
| Analytics | Privacy-friendly tool (e.g. PostHog self-hosted or Plausible) | No PII, no precise location |
| Error tracking | Sentry (or equivalent) | Redact request IDs and phone numbers |

**Decision required:** Convex vs Supabase. This PRD is written so the choice only affects `lib/api` and `lib/realtime`.

---

## 7. Authoritative product rules

These rules come from the proposal and must be reflected exactly in the UI. The server is the source of truth; the frontend mirrors these rules and never overrides them.

1. **Three fixed pickup points:** Uphill/Main Gate, Downhill, Agric.
2. **One request per device per 30 minutes.** Students do not create accounts.
3. **Each request expires 10 minutes after submission** if not served.
4. **A location is recommendation-eligible only when it has at least 4 unassigned, unexpired requests.**
5. **Accepting an assignment reserves 4 requests**, so two drivers cannot be assigned the same passengers.
6. **Drivers may accept, ignore, or cancel** an assignment. Cancelling releases the reserved requests.
7. **Drivers can mark themselves as on the way.** Students at that pickup point see the update.
8. **Pickup is confirmed only after passengers are collected.** The 4 reserved requests are then removed from the active queue.
9. **Real-time updates require internet access.**

### 7.1 Canonical states

**Request**

| State | Meaning | Visible to student as |
|---|---|---|
| `waiting` | Active, unexpired, not reserved | "Waiting for a driver" |
| `reserved` | Held by an accepted assignment | "Driver assigned" |
| `picked_up` | Driver confirmed pickup | "Picked up" |
| `expired` | 10 minutes elapsed without pickup | "Request expired" |
| `cancelled` | Reserved then released by driver cancellation, or student cancellation if approved | Returns to `waiting` if still unexpired; otherwise not shown |

**Assignment**

| State | Meaning | Driver UI |
|---|---|---|
| `accepted` | 4 requests reserved for this driver | "Passengers reserved — head to {point}" |
| `en_route` | Driver signalled movement | "On the way" |
| `completed` | Pickup confirmed | Closed, success |
| `cancelled` | Driver or admin released it | Closed, requests released |
| `auto_cancelled` | All reserved requests expired before pickup | Closed with explanation |

### 7.2 Count definitions (must be identical across UI and API)

| Count | Definition | Shown to |
|---|---|---|
| `available` | Requests in `waiting`, unexpired, unassigned | Students (own point only), drivers (all points), admins |
| `reserved` | Requests in `reserved` under a live assignment | Drivers, admins |
| `enRouteDrivers` | Assignments in `en_route` heading to that point | Students (own point), drivers, admins |
| `oldestWaitSeconds` | Age of the oldest `waiting` request at the point | Drivers, admins |
| `recommendationEligible` | `available >= 4` | Drivers, admins |

> **Important:** a student sees only the **available** count at their own point plus the driver-on-way indicator, not counts at other points. This avoids encouraging students to chase perceived shorter queues and matches the proposal ("see the active request count at their location"). See Open Decision D4.

---

## 8. Information architecture and routes

### 8.1 Route map

| Route | Audience | Rendering | Purpose |
|---|---|---|---|
| `/` | Student | Static shell + client island | Pickup selection and request submission |
| `/status` | Student | Client | Active request status, countdown, local count, driver-on-way |
| `/help` | Student | Static | How it works, one-request rule, privacy note |
| `/driver/login` | Driver | Client form | Driver sign-in |
| `/driver` | Driver | Client | Live dashboard, recommendation, active assignment |
| `/driver/assignment/[id]` | Driver | Client | Optional deep link to one assignment; otherwise handled on `/driver` |
| `/admin/login` | Admin | Client form | Admin sign-in |
| `/admin` | Admin | Client | Live overview tiles and activity |
| `/admin/requests` | Admin | Client | Request queue with filters |
| `/admin/assignments` | Admin | Client | Assignment monitor |
| `/admin/drivers` | Admin | Client | Driver list and management |
| `/admin/drivers/new` | Admin | Client | Create driver |
| `/admin/activity` | Admin | Client | Audit/activity log |
| `/403` | All | Static | Unauthorized/inactive account |
| `/404` | All | Static | Not found |
| `/offline` | All | Static | Fallback when navigation fails offline |

### 8.2 Navigation rules

- Students see no global navigation; only a minimal header and contextual links.
- Drivers see a compact header: wordmark, driver name, sign out. One dashboard screen, no sidebar.
- Admins see a sidebar on desktop and a drawer on mobile.
- `/status` requires an active or recently completed/expired request receipt; otherwise redirect to `/`.
- Authenticated users visiting `/driver/login` or `/admin/login` are redirected to their dashboard.
- Unauthenticated users visiting a protected route are redirected to the matching login with `?next=` preserved, but only same-origin paths are accepted.

---

## 9. UX principles and design system

### 9.1 Principles

1. **One decision per screen.** The student makes one choice: where they are waiting.
2. **Show state, not instructions.** "Driver on the way" beats "Please wait for a driver to accept your request."
3. **Never fake certainty.** Reservation and pickup states appear only after server confirmation.
4. **Designed for outdoors.** High contrast, large type, no thin grey text, no reliance on subtle colour.
5. **Forgiving on bad networks.** Cached last-known state, explicit freshness labels, safe retries.
6. **Thumb-first.** Primary actions in the lower half on mobile; 48×48 px minimum targets.
7. **Quiet real-time.** Counts update without layout shift or noise; screen readers are not spammed.

### 9.2 Design tokens

| Token | Value | Notes |
|---|---|---|
| `--color-bg` | `#F7F8F6` | Warm off-white, readable in sunlight |
| `--color-surface` | `#FFFFFF` | Cards |
| `--color-text` | `#111813` | Near-black, ≥ 15:1 on surface |
| `--color-muted` | `#4A5A50` | ≥ 7:1 on surface |
| `--color-primary` | `#0B6B3A` | Campus green; white text passes AA |
| `--color-primary-strong` | `#085229` | Pressed/hover |
| `--color-accent` | `#C9A227` | Highlights, recommendation badge; never sole indicator |
| `--color-warning` | `#9A5B00` | Expiring soon |
| `--color-danger` | `#B3261E` | Errors, destructive actions |
| `--color-success` | `#1B7F4B` | Confirmed pickup |
| `--color-border` | `#D8DED9` | 1 px borders |
| `--radius` | `12px` cards, `8px` controls | |
| `--shadow-card` | `0 1px 2px rgba(0,0,0,.06), 0 4px 12px rgba(0,0,0,.04)` | Subtle |
| `--font-sans` | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` | No web-font download on critical path |
| Type scale | 14 / 16 / 18 / 24 / 32 / 40 px | Base 16 px; never below 14 px |
| Spacing | 4 px base, 8/12/16/24/32/48 | |
| Touch target | ≥ 48 px | |

### 9.3 Responsive breakpoints

| Name | Width | Behaviour |
|---|---|---|
| `sm` | 360 px | Small Android; single column; compact header |
| `md` | 768 px | Tablet; 2-column admin cards |
| `lg` | 1024 px | Desktop; admin sidebar, 3-column counts |
| `xl` | 1280 px | Max content width 1200 px |

Mobile-first CSS. No horizontal scrolling at 320 px. Test at 360×640 and 390×844.

### 9.4 Motion and feedback

- Respect `prefers-reduced-motion`.
- Transitions ≤ 200 ms; no parallax or autoplay.
- Use skeletons for first load; inline spinners for actions; toasts for confirmed outcomes.
- Do not animate count changes in a way that moves adjacent content.

---

## 10. Screen specifications

### 10.1 S1 — Student landing (`/`)

**Purpose:** choose a pickup point and submit exactly one request.

**Layout (mobile)**

```
┌─────────────────────────────────┐
│ CampusRide        Help          │
├─────────────────────────────────┤
│ Where are you waiting?          │
│ Choose your pickup point.       │
│                                 │
│ ┌─────────────────────────────┐ │
│ │ ● Uphill / Main Gate        │ │
│ │   Main entrance area        │ │
│ └─────────────────────────────┘ │
│ ┌─────────────────────────────┐ │
│ │ ○ Downhill                  │ │
│ │   Beside the downhill park  │ │
│ └─────────────────────────────┘ │
│ ┌─────────────────────────────┐ │
│ │ ○ Agric                     │ │
│ │   Agric road pickup         │ │
│ └─────────────────────────────┘ │
│                                 │
│ [ Request from Uphill       ]   │
│                                 │
│ One request per device every    │
│ 30 minutes. No account needed.  │
└─────────────────────────────────┘
```

**Components:** `PageHeader`, `PickupPointRadioGroup`, `PickupPointCard`, `Button`, `InlineNotice`, `HelpLink`, `ConnectionBanner`.

**Behaviour**

- Pickup points rendered from a typed constant; no network call required to render the shell.
- Cards behave as a radio group: tap selects, keyboard arrows move selection, `Enter`/`Space` selects.
- CTA is disabled until a point is selected. Label updates to "Request from {point}".
- Tapping CTA opens a lightweight confirmation sheet:
  - Title: "Request from {point}?"
  - Body: "You can make one request every 30 minutes. Your request expires after 10 minutes."
  - Primary: "Yes, request" / Secondary: "Change point".
- On confirm: disable button, show spinner, send idempotent create request, then route to `/status`.
- **No counts are shown before submission** (see D4).
- If an active request already exists (server or local receipt), redirect to `/status` without allowing a second submission.
- If the device is in cooldown after a completed/expired request, show the Cooldown state instead of the form (Section 10.3).
- If offline, keep the form visible but disable submission with "You need internet to send a request."

**Validation**

- Pickup point must be one of the three enums.
- Client prevents double taps; server idempotency key still required.
- Errors mapped from server:
  - `DEVICE_COOLDOWN` → Cooldown state with `retryAt`.
  - `ACTIVE_REQUEST_EXISTS` → redirect to `/status`.
  - `RATE_LIMITED` → inline notice with retry time.
  - `NETWORK_ERROR` → toast "Could not send your request. Check your connection and try again."
  - Unknown → generic error with request ID for support.

**Empty/error states**

- Skeleton only if pickup-point metadata becomes remote in future.
- Fatal load failure → error card with "Try again".

---

### 10.2 S2 — Student status (`/status`)

**Purpose:** the student's single source of truth after submitting.

**Layout**

```
┌─────────────────────────────────┐
│ CampusRide                      │
├─────────────────────────────────┤
│  ● Waiting for a driver         │
│  Downhill                       │
│                                 │
│  ┌───────────────────────────┐  │
│  │ 6 students waiting here   │  │
│  │ 1 driver on the way       │  │
│  └───────────────────────────┘  │
│                                 │
│  Expires in 24:18               │
│  Requested at 14:02             │
│                                 │
│  [ I have been picked up? ]     │  (optional, see D2)
│  [ Cancel request ]             │  (not in V1 unless D2 approved)
└─────────────────────────────────┘
```

**States**

| State | Headline | Supporting text | Visual |
|---|---|---|---|
| `waiting` | "Waiting for a driver" | "{N} students waiting here" + expiry countdown | Neutral card, primary status dot |
| `reserved` | "Driver assigned" | "A driver is preparing to come to {point}" | Accent badge |
| `en_route` | "Driver on the way" | "A driver is heading to {point}" | Success banner, live indicator |
| `picked_up` | "Picked up" | "You can request again at {time}" | Success confirmation |
| `expired` | "Request expired" | "You can request again at {time}" | Warning |
| `cancelled` | "Request cancelled" | "You can request again at {time}" | Neutral |

**Driver-on-the-way indicator**

- Derived from `enRouteDrivers > 0` for the student's point.
- Show as a banner, not a per-student promise: "A driver is on the way to {point}."
- Do **not** show driver name, phone, plate, or ETA in V1.
- If the driver cancels after being en route, the banner disappears on the next real-time update; copy returns to waiting/assigned based on request state.

**Countdown**

- Derived from server `expiresAt` and a cached `serverTimeOffset`, refreshed on each API response and `visibilitychange`.
- Display `mm:ss` under 1 hour; update once per second but do not re-render the whole page (isolated `Countdown` component).
- Announce to assistive tech only at 5 minutes, 1 minute, and expiry; never every second.
- When it reaches zero: show "Expired" optimistically, then reconcile with server; never re-enable submission until the server confirms cooldown status.

**Reload recovery**

- Primary: `GET /me/request` via anonymous session cookie.
- Fallback: a non-sensitive local receipt `{ requestId, pickupPoint, expiresAt }` under `campusride.activeRequest`.
- If both are missing, redirect to `/`.
- Receipt is cleared when the server reports no active request, after the cooldown ends.

**Live update rules**

- Subscribe to own request channel and location summary for own point only.
- On reconnect or tab focus: refetch once, then resume subscription.
- If disconnected > 15 s: show "Reconnecting…" banner and keep last-known state with "Last updated {time}".
- Never move the student to another screen automatically after pickup; show the success state in place.

---

### 10.3 S3 — Student cooldown / expired

**Purpose:** explain why another request is blocked and when it becomes available.

- Headline: "You can request again soon"
- Body: "Your last request was at {time}. One request is allowed every 30 minutes."
- Countdown to `retryAt`.
- Primary CTA disabled until zero, then becomes "Request again" and returns to `/`.
- If the last request was picked up, add: "Hope you got where you were going."
- If the last request expired, add: "Your request expired because no driver picked it up in time."

This state renders on `/` when `GET /me/request` returns `cooldown` or when a submission returns `DEVICE_COOLDOWN`.

---

### 10.4 S4 — Driver login (`/driver/login`)

**Fields**

- Email (type `email`, autocomplete `username`)
- Password (type `password`, autocomplete `current-password`, show/hide toggle)

**Behaviour**

- Submit disabled while pending; spinner on button.
- Server errors:
  - Invalid credentials → "Email or password is incorrect." (do not reveal which)
  - Inactive account → "This driver account is inactive. Contact the administrator."
  - Rate limited → "Too many attempts. Try again in {n} minutes."
- On success, redirect to `next` if it is a same-origin `/driver` path, otherwise `/driver`.
- Link: "Account problems? Contact the pilot administrator (Daniel Akinwunmi / Daniel Aledare)." No self-service reset in V1.
- If already authenticated, redirect to `/driver`.

---

### 10.5 S5 — Driver dashboard (`/driver`)

**Purpose:** see demand and manage one assignment at a time.

**Layout (mobile)**

```
┌─────────────────────────────────┐
│ CampusRide      Amaka • Sign out│
├─────────────────────────────────┤
│ ● Live                          │
│                                 │
│ ┌─────────────────────────────┐ │
│ │ RECOMMENDED                 │ │
│ │ Downhill                    │ │
│ │ 7 passengers waiting        │ │
│ │ Accepting reserves 4.       │ │
│ │ [ Accept ]     [ Ignore ]   │ │
│ └─────────────────────────────┘ │
│                                 │
│ Demand right now                │
│ ┌────────┬────────┬─────────┐   │
│ │ Uphill │Downhill│ Agric   │   │
│ │   2    │   7    │   1     │   │
│ │  wait  │  wait  │  wait   │   │
│ └────────┴────────┴─────────┘   │
│                                 │
│ Active assignment               │
│ Downhill • 4 passengers         │
│ Accepted 14:05                  │
│ [ Mark on the way ]             │
│ [ Confirm pickup ]              │
│ [ Cancel assignment ]           │
└─────────────────────────────────┘
```

**Location cards**

- Always show all three points.
- Primary number = `available`; secondary = `reserved` (if > 0) and `enRouteDrivers` (if > 0).
- Show oldest wait as "oldest 6 min" when available > 0.
- Recommendation-eligible points get a badge and accent border. Badge text is not the only signal; include the word "Recommended".
- Counts update live without animation that shifts layout. Use tabular numbers.
- Card tap does nothing in V1; acceptance happens only through the recommendation card (avoids accidental reservations). See D5.

**Recommendation card**

- Visible only when at least one point is eligible and the driver has no active assignment.
- Rank by server-provided recommendation (expected: highest `available`, tie-break oldest wait). Frontend displays only; no ranking logic.
- Copy: "{Point} has {N} passengers waiting. Accepting reserves 4."
- Primary **Accept**, secondary **Ignore**.
- **Accept** is one tap, then a blocking spinner and disabled state. No extra confirmation because cancellation is available; this optimises response time. A toast confirms "4 passengers reserved at {point}."
- **Ignore** hides the card locally until the recommendation materially changes (point or eligible count changes) or 2 minutes pass. Ignore is **not** sent to the server in V1; it is a UI preference. If multiple points are eligible, Ignore advances to the next eligible point.
- If the count drops below 4 before the driver taps, the card updates or disappears. If the server rejects the accept because counts changed, show "Demand changed — those passengers are no longer available" and refresh.

**Active assignment panel**

- Only one active assignment per driver in V1. If the server ever returns more, show the oldest and log an error.
- Display: point, reserved count (normally 4, but see partial expiry), accepted time, current status.
- Actions:
  - `accepted`: primary **Mark on the way**; secondary **Confirm pickup**; tertiary **Cancel assignment**.
  - `en_route`: primary **Confirm pickup**; tertiary **Cancel assignment**.
  - `completed` / `cancelled`: panel disappears after a success toast; counts refresh.
- **Confirm pickup** opens a confirmation dialog: "Confirm you have picked up {n} passengers at {point}? This removes their requests." Primary "Yes, confirm pickup" / Secondary "Not yet".
- **Cancel assignment** opens a destructive confirmation: "Release these {n} passengers? They will become available to other drivers." Primary "Yes, release" / Secondary "Keep assignment".
- While any mutation is pending, all assignment actions are disabled to prevent double submission.
- Partial reservation: if some requests expire, the panel shows "2 of 4 passengers remaining" and the confirm dialog uses the current count. If zero remain, the server auto-cancels; UI shows "This assignment expired" and returns to the recommendation state.
- On `409 CONFLICT` for accept: toast "Another driver just accepted these passengers", refresh counts, keep the driver on the dashboard.
- On network failure: keep the panel, show inline retry, do not assume success.

**Connection and freshness**

- Header shows `Live` when subscribed, `Reconnecting…` when not, `Offline` when `navigator.onLine === false`.
- If stale > 15 s, add "Last updated {relative time}" to the demand section.
- On `online` or tab focus, force refetch before trusting cached counts.
- Read-only cache is acceptable while offline; actions are disabled.

**Empty states**

- No eligible point: "No pickup point has 4 waiting passengers yet. Counts update automatically."
- No assignment and no recommendation: same as above.
- All counts zero: "No students are waiting right now."

---

### 10.6 S6 — Admin overview (`/admin`)

**Purpose:** operational awareness during the pilot.

**Cards**

| Tile | Definition |
|---|---|
| Waiting now | Total `waiting` requests across points |
| Reserved now | Total `reserved` requests |
| On the way | Assignments in `en_route` |
| Pickups today | `picked_up` requests since 00:00 campus time |
| Expired today | `expired` requests since 00:00 |
| Active drivers | Driver accounts with a session or activity in last 24 h (define server-side) |

**Sections**

- Per-point summary: available, reserved, en-route drivers, oldest wait.
- Live activity feed: latest 20 events with timestamp, type, point, short description. No passenger PII.
- Quick links to requests, assignments, drivers.
- Data refreshes via admin subscription; fallback polling every 10 s.

---

### 10.7 S7 — Admin requests (`/admin/requests`)

- Table columns: Request ID (short), Point, Status, Created, Expires/Expired, Age, Assignment ID (if any).
- Filters: point, status, time range.
- Default sort: newest first. Max 50 rows per page, cursor pagination.
- Read-only in V1. No passenger identity is available.
- Row click opens a side panel with raw timestamps and status history if the API provides it.
- Empty state: "No requests match these filters."

---

### 10.8 S8 — Admin assignments (`/admin/assignments`)

- Table: Assignment ID, Driver, Point, Reserved count, Status, Accepted, En route at, Completed/Cancelled at.
- Filters: point, status, driver, date.
- Actions: **Force cancel** with confirmation and required reason (stored in audit log). This is the only mutating action in V1.
- Highlight assignments active > 20 minutes as "Long-running" with a warning icon.
- Empty state and pagination as above.

---

### 10.9 S9 — Admin drivers (`/admin/drivers`)

**List**

- Columns: Name, Phone, Email, Status (Active/Inactive), Created, Last login.
- Search by name/email/phone; filter by status.
- Primary action: **Add driver**.

**Create driver (`/admin/drivers/new`)**

- Fields: full name (required), phone (required, Nigerian format hint), email (required, unique), temporary password (required, min 8, generated option).
- Validation inline on blur and on submit; server duplicate-email error mapped to the email field.
- On success: toast with "Driver created. Share the temporary password securely."; return to list.
- No email invitation in V1; admin communicates credentials offline.

**Row actions**

- **Deactivate** / **Reactivate** with confirmation.
- **Reset password**: generates a temporary password and displays it once in a modal with copy button; requires confirmation.
- Deactivation immediately invalidates sessions server-side; the driver's open tab shows a 403 screen on the next request or subscription event.
- Do not hard-delete drivers; preserve history.

---

### 10.10 S10 — Admin activity (`/admin/activity`)

- Chronological audit log: request created/expired, assignment accepted/en route/cancelled/completed, driver created/deactivated/reactivated, admin force-cancel.
- Columns: time, actor (student/driver/admin/system), action, point, reference ID, reason (if any).
- Filters: actor type, action, date, point.
- Export is out of scope for V1.

---

### 10.11 S11 — Error and system states

| State | Screen/behaviour |
|---|---|
| 403 inactive driver | Full-screen card: "Your driver account is inactive. Contact the Daniel Akinwunmi & Daniel Aledare administrator." Sign-out button. |
| 404 | "Page not found" + role-appropriate home link. |
| 500 / error boundary | "Something went wrong" + request ID + retry. Driver/admin keep session. |
| Offline | Persistent banner. Cached read-only data. Actions disabled with reason. |
| Session expired | Redirect to login with "Your session ended. Sign in again." Preserve safe `next`. |
| Realtime unavailable | Banner "Live updates paused — reconnecting", fallback polling, freshness label. |
| Clock skew detected | Use server offset; never show negative countdowns. |

---

## 11. Component architecture

### 11.1 Folder structure

```
app/
  (student)/
    page.tsx                 # S1 landing
    status/page.tsx          # S2
    help/page.tsx
  driver/
    login/page.tsx
    page.tsx                 # S5
    assignment/[id]/page.tsx
  admin/
    login/page.tsx
    layout.tsx               # sidebar/drawer + auth shell
    page.tsx
    requests/page.tsx
    assignments/page.tsx
    drivers/page.tsx
    drivers/new/page.tsx
    activity/page.tsx
  api/                       # only if using Next route handlers as BFF
  layout.tsx
  error.tsx
  not-found.tsx

components/
  ui/                        # shadcn primitives: button, dialog, sheet, toast, input...
  shared/
    AppHeader.tsx
    ConnectionBanner.tsx
    Countdown.tsx
    StatusBadge.tsx
    EmptyState.tsx
    ErrorState.tsx
    ConfirmDialog.tsx
    LiveCount.tsx
    RelativeTime.tsx
  student/
    PickupPointRadioGroup.tsx
    PickupPointCard.tsx
    RequestConfirmationSheet.tsx
    RequestStatusCard.tsx
    DriverOnWayBanner.tsx
    CooldownCard.tsx
  driver/
    LocationCountGrid.tsx
    LocationCountCard.tsx
    RecommendationCard.tsx
    ActiveAssignmentPanel.tsx
    AssignmentActionDialog.tsx
  admin/
    StatTile.tsx
    RequestsTable.tsx
    AssignmentsTable.tsx
    DriversTable.tsx
    DriverForm.tsx
    ActivityFeed.tsx
    AdminSidebar.tsx

hooks/
  useDeviceRequest.ts
  useLocationSummaries.ts
  useMyRequest.ts
  useDriverAssignment.ts
  useRecommendation.ts
  useRealtimeStatus.ts
  useServerClock.ts
  useOnlineStatus.ts
  useDocumentTitle.ts

lib/
  api/
    client.ts                # typed fetch wrapper, error normalization
    student.ts
    driver.ts
    admin.ts
  realtime/
    provider.tsx             # subscription lifecycle and reconnect
    channels.ts
  auth/
    session.ts
    guards.ts
  device/
    receipt.ts               # localStorage receipt + multi-tab sync
  validation/
    schemas.ts               # Zod schemas for all payloads
  analytics.ts
  format.ts                  # time, counts, relative time
  constants.ts               # pickup points, copy constants

types/
  api.ts                     # generated or hand-written contract types
```

### 11.2 Component rules

- **Server Components by default** for static shells and admin layout; client components only where interactivity or subscriptions are needed.
- No component imports the backend SDK directly; all access goes through `lib/api` or `lib/realtime`.
- Every async surface has explicit `loading`, `empty`, `error`, `stale`, and `success` states.
- All user-facing strings live in `lib/constants.ts` or a copy module for future localization.
- No business rule is duplicated in more than one component. Thresholds (`4`, `30 minutes`) come from server payloads or shared constants, never hardcoded in three places.
- Presentational components do not fetch. Container hooks fetch and pass typed props.

### 11.3 Key component contracts

```ts
type PickupPointId = 'uphill' | 'downhill' | 'agric';

interface PickupPoint {
  id: PickupPointId;
  name: string;        // "Uphill / Main Gate"
  shortName: string;   // "Uphill"
  landmark: string;    // helper copy under the name
}

interface LocationSummary {
  pointId: PickupPointId;
  available: number;
  reserved: number;
  enRouteDrivers: number;
  oldestWaitSeconds: number | null;
  recommendationEligible: boolean;
  updatedAt: string;
}

interface StudentRequestView {
  id: string;
  pointId: PickupPointId;
  status: 'waiting' | 'reserved' | 'picked_up' | 'expired' | 'cancelled';
  createdAt: string;
  expiresAt: string;
  retryAt: string;              // submission + 30 min
  assignmentStatus: 'accepted' | 'en_route' | 'completed' | null;
}

interface DriverAssignmentView {
  id: string;
  pointId: PickupPointId;
  status: 'accepted' | 'en_route' | 'completed' | 'cancelled' | 'auto_cancelled';
  reservedCount: number;        // may be < 4 after partial expiry
  initialReservedCount: number; // 4 at acceptance
  acceptedAt: string;
  enRouteAt: string | null;
  closedAt: string | null;
}
```

---

## 12. State and data architecture

### 12.1 State categories

| Category | Owner | Examples | Rules |
|---|---|---|---|
| Server state | TanStack Query | summaries, own request, assignment, admin tables | Server is authoritative; refetch on focus/reconnect; mutations invalidate related keys |
| Realtime state | Subscription adapter | live counts, own status, activity | Merge into query cache; never replace with unvalidated partial data |
| URL state | Router | admin filters, pagination, `next` | Shareable and back-button safe |
| Local UI state | Component | selected point, dialog open, ignored recommendation | Ephemeral |
| Persisted client state | `localStorage` | request receipt, ignored-until timestamp | Non-sensitive only; namespaced keys; synced across tabs |

### 12.2 Query keys

```ts
['locationSummaries']                       // all points (driver/admin)
['locationSummary', pointId]                // student own point
['myRequest']                               // student
['driverAssignment']                        // current driver
['recommendation']                          // derived from summaries
['admin', 'overview']
['admin', 'requests', filters]
['admin', 'assignments', filters]
['admin', 'drivers', filters]
['admin', 'activity', filters]
```

### 12.3 Mutation policy

- All mutations require an idempotency key generated with `crypto.randomUUID()`.
- Disable the triggering control while pending; show an inline spinner.
- Do **not** optimistically mark an assignment accepted, en route, or completed. These are safety-critical states. Use a pending state and wait for the server.
- Optimistic updates are allowed only for cosmetic things (hiding an ignored recommendation).
- On success: invalidate affected queries and let the realtime update arrive.
- On error: map to a typed error, keep context, offer one clear retry.
- Retries: network errors only, max 2, exponential backoff with jitter. Never auto-retry a `409`, `403`, or validation error.

### 12.4 Error normalisation

All API errors become:

```ts
interface ApiError {
  code:
    | 'DEVICE_COOLDOWN'
    | 'ACTIVE_REQUEST_EXISTS'
    | 'RATE_LIMITED'
    | 'ASSIGNMENT_CONFLICT'
    | 'ASSIGNMENT_NOT_FOUND'
    | 'ASSIGNMENT_STATE_INVALID'
    | 'NO_ELIGIBLE_PASSENGERS'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'VALIDATION'
    | 'NETWORK'
    | 'SERVER'
    | 'UNKNOWN';
  message: string;       // safe to show after copy mapping
  retryAt?: string;
  requestId?: string;    // support reference, not PII
}
```

The UI maps `code` to copy. It never renders a raw server message.

### 12.5 Multi-tab behaviour

- Request receipt changes propagate via the `storage` event; all tabs converge on the same request state.
- Submitting in one tab disables submission in another on the next focus or storage event.
- Realtime subscriptions are per tab; that is acceptable in V1. A leader-election optimization is unnecessary.
- Signing out in one tab signs out others on next request (server session invalidated).

---

## 13. Real-time model

### 13.1 Channels and payloads

| Channel | Subscriber | Payload | Authorization |
|---|---|---|---|
| `student:me` | Student tab | `StudentRequestView` + `retryAt` | Anonymous signed session cookie; server resolves device |
| `location:{pointId}` | Student (own point), driver, admin | `LocationSummary` | Public aggregate for student's own point; driver/admin all points |
| `driver:me` | Driver | `DriverAssignmentView` + `LocationSummary[]` | Driver session |
| `admin:live` | Admin | overview + activity events | Admin session |

Do **not** broadcast raw passenger rows to student or driver clients. Aggregates only. Driver assignment payloads may include reserved counts and timestamps, never passenger identity.

### 13.2 Event semantics

- Subscription delivers full snapshots, not deltas, for request/assignment state. Full snapshots are simpler and idempotent.
- Counts may be deltas or snapshots; the adapter normalizes to a full `LocationSummary`.
- Events include `updatedAt`/`version`. Ignore out-of-order payloads using version or timestamp.
- On subscribe success: fetch a fresh snapshot, then process subscription events.
- On reconnect: refetch snapshots, then resubscribe. Do not replay missed events.
- On token/session expiry: close subscriptions, redirect to login.

### 13.3 Fallback polling

| Surface | Interval when realtime unavailable |
|---|---|
| Student status | 10 s |
| Driver dashboard | 5 s |
| Admin overview | 10 s |
| Tables | No polling; manual refresh + on focus |

Polling stops when the tab is hidden. Resume immediately on visibility.

### 13.4 Freshness contract

- `Live`: subscription connected and last update < 15 s ago.
- `Reconnecting`: disconnected < 60 s, retrying.
- `Offline`: `navigator.onLine === false`.
- `Stale`: no update for 15–60 s; show "Last updated {relative}".
- `Paused`: tab hidden; no user-facing label until focus.

---

## 14. Frontend data contract (backend-agnostic)

These are the operations the frontend requires. Names are illustrative; the backend may expose REST, server actions, or Convex functions. The shapes and semantics are binding.

### 14.1 Student

```ts
// GET /me/request
// Returns the current anonymous device state.
type MeResponse =
  | { state: 'none'; serverTime: string }
  | { state: 'active'; request: StudentRequestView; summary: LocationSummary; serverTime: string }
  | { state: 'cooldown'; retryAt: string; lastRequest: Pick<StudentRequestView, 'pointId' | 'status' | 'createdAt'>; serverTime: string };

// POST /requests  { pointId, idempotencyKey }
// 201 -> { request: StudentRequestView; summary: LocationSummary }
// 409 DEVICE_COOLDOWN | ACTIVE_REQUEST_EXISTS
// 429 RATE_LIMITED
```

Rules:

- `POST /requests` is idempotent per `idempotencyKey` and per device.
- The server returns `retryAt = createdAt + 30 minutes` for cooldown, regardless of early pickup, unless D3 changes it.
- `GET /me/request` must work after reload and after localStorage is cleared, using the anonymous cookie.

### 14.2 Driver

```ts
// POST /driver/session  { email, password }
// 200 -> { driver: { id, name, email }, serverTime }
// 401 UNAUTHORIZED | 403 FORBIDDEN | 429 RATE_LIMITED

// GET /driver/dashboard
// 200 -> { summaries: LocationSummary[]; assignment: DriverAssignmentView | null; recommendation: Recommendation | null; serverTime }

interface Recommendation {
  pointId: PickupPointId;
  available: number;
  oldestWaitSeconds: number;
}

// POST /driver/assignments  { pointId, idempotencyKey }
// 201 -> { assignment: DriverAssignmentView }
// 409 ASSIGNMENT_CONFLICT | NO_ELIGIBLE_PASSENGERS

// POST /driver/assignments/:id/en-route  { idempotencyKey }
// 200 -> { assignment: DriverAssignmentView }
// 409 ASSIGNMENT_STATE_INVALID

// POST /driver/assignments/:id/complete  { idempotencyKey, expectedReservedCount }
// 200 -> { assignment: DriverAssignmentView }
// 409 ASSIGNMENT_STATE_INVALID

// POST /driver/assignments/:id/cancel  { idempotencyKey }
// 200 -> { assignment: DriverAssignmentView }
```

`expectedReservedCount` prevents confirming pickup for a different passenger count after partial expiry. If it mismatches, the server returns `ASSIGNMENT_STATE_INVALID` and the UI refreshes.

### 14.3 Admin

```ts
GET    /admin/overview
GET    /admin/requests?point=&status=&from=&to=&cursor=
GET    /admin/assignments?point=&status=&driverId=&cursor=
GET    /admin/drivers?q=&status=&cursor=
POST   /admin/drivers                      { name, phone, email, temporaryPassword }
PATCH  /admin/drivers/:id                  { active: boolean }
POST   /admin/drivers/:id/reset-password   -> { temporaryPassword }
POST   /admin/assignments/:id/force-cancel { reason, idempotencyKey }
GET    /admin/activity?actor=&action=&point=&from=&to=&cursor=
```

All list endpoints return `{ items, nextCursor, serverTime }`. The frontend never loads an unbounded list.

### 14.4 Session shape

```ts
type Session =
  | { role: 'anonymous'; deviceId: string }   // server-resolved, not exposed as raw ID in UI
  | { role: 'driver'; driverId: string; name: string }
  | { role: 'admin'; adminId: string; name: string };
```

Sessions are httpOnly cookies. JavaScript never reads or stores a bearer token in `localStorage`.

---

## 15. Device identity and the 30-minute limit

The proposal leaves this open: "Decide how to implement privacy-conscious device-based request limits." This PRD recommends the following.

### 15.1 Recommended approach

1. On first visit, the server issues an opaque, signed **anonymous session cookie** (httpOnly, `SameSite=Lax`, `Secure` in production, 30-day expiry). This is the device identity for rate limiting.
2. The server records `lastRequestAt` per device identity and enforces the 30-minute rule atomically.
3. The frontend stores only a **non-sensitive receipt** in `localStorage` for instant reload UI:
   - key: `campusride.activeRequest.v1`
   - value: `{ requestId, pointId, submittedAt, expiresAt }`
4. On load, the frontend calls `GET /me/request`. The server response always wins; the receipt is only a hint to avoid a flash of the form.
5. If the receipt is missing but the cookie exists, the status page still restores.
6. If the cookie is missing but the receipt exists, show the status page in a read-only "restore" state and ask the server; if the server has no record, clear the receipt and allow a new request.

### 15.2 Limitations (must be accepted explicitly)

- Clearing cookies or using private browsing bypasses the limit.
- Multiple browsers on one phone count as separate devices.
- Shared phones count as one device.
- No fingerprinting or intrusive device identification in V1.

### 15.3 Abuse mitigation (optional, subject to privacy review)

- Server-side IP + coarse user-agent rate limiting as a secondary guard, with a higher threshold than the device rule.
- Never use IP as the primary identity; campus NAT/shared Wi-Fi would block legitimate students.
- Log rate-limit events without storing raw IPs longer than necessary.

### 15.4 UI implications

- Cooldown is shown from server `retryAt`, never from a client-only timer.
- The submit button is disabled during cooldown with a clear reason.
- If the server says `DEVICE_COOLDOWN` but the UI thought the device was free, trust the server and show the cooldown screen.
- Do not attempt to "repair" a clock by trusting the device.

---

## 16. Authentication and authorization

### 16.1 Sessions

- httpOnly, secure, same-site cookies.
- Driver sessions: 12-hour idle expiry, 7-day absolute expiry (or per backend policy).
- Admin sessions: shorter idle expiry, e.g. 30 minutes.
- Anonymous student sessions: 30 days, refreshed on use.
- CSRF: same-site cookies plus an origin check on mutations; if cross-site is required, use a double-submit token.

### 16.2 Route protection

- `middleware.ts` checks the session cookie for `/driver/*` and `/admin/*` and redirects unauthenticated users.
- Server layouts re-check role and active status. Middleware alone is not authorization.
- Client-side guards are for UX (hide admin links, avoid flashes), not security.
- Inactive driver: server returns 403; UI shows the inactive-account screen and clears the client session state.

### 16.3 Login security UX

- No account enumeration: generic invalid-credentials copy.
- Rate-limit feedback with retry time.
- Password managers supported (`autocomplete` attributes, standard form semantics).
- No "remember me" checkbox in V1; session length is server-controlled.
- Sign-out posts to the server, clears cookies, clears query cache, and navigates to login.

### 16.4 Admin safety

- Destructive actions require confirmation and, for force-cancel, a reason.
- Admin pages never display passenger PII because none is collected in V1.
- Driver phone numbers are visible to admins only.
- Audit every admin mutation with actor, timestamp, target, and reason.

---

## 17. Edge cases and error handling

| # | Scenario | Expected frontend behaviour |
|---|---|---|
| E1 | Student double-taps submit | Button disables immediately; same idempotency key reused on retry; server returns one request |
| E2 | Two tabs submit simultaneously | One wins; other receives `ACTIVE_REQUEST_EXISTS` and redirects to status |
| E3 | Request expires while page is open | Countdown hits zero → show expired; call server to confirm; show cooldown/retry |
| E4 | Driver accepts as counts drop below 4 | Server rejects with `NO_ELIGIBLE_PASSENGERS`; card updates; toast explains |
| E5 | Two drivers accept the same passengers | One succeeds; other gets `ASSIGNMENT_CONFLICT`; toast "Another driver just accepted these passengers"; counts refresh |
| E6 | Reserved request expires before pickup | Panel shows reduced reserved count; confirm dialog uses current count; zero → auto-cancel message |
| E7 | Driver marks en route, then cancels | Student banner disappears; requests return to waiting if unexpired; counts refresh |
| E8 | Driver loses connection mid-mutation | No optimistic success; show retry; on reconnect, fetch assignment state |
| E9 | Driver account deactivated while logged in | Next request/subscription event returns 403; show inactive screen; sign out |
| E10 | Student clears cookies but keeps receipt | Status page calls server; if no record, clear receipt and allow new request |
| E11 | Student uses private browsing | New device identity; limit bypass accepted (documented) |
| E12 | Device clock is wrong | Countdown uses server offset; never negative |
| E13 | Realtime disconnects | Banner + polling fallback + freshness label; actions remain available if server reachable |
| E14 | Browser back after submit | `/` detects active request and redirects to `/status` |
| E15 | Admin creates duplicate driver email | Inline field error from `VALIDATION`; form values preserved |
| E16 | Admin force-cancels an assignment | Driver panel closes on next update with "Assignment cancelled by administrator"; requests released |
| E17 | Session expires on admin form | Redirect to login with message; do not silently discard entered data if avoidable (draft in memory only) |
| E18 | Very large counts | Layout supports 3-digit counts without wrapping; use tabular numbers |
| E19 | Pickup point metadata fails to load (future remote config) | Show retry; never submit with an unknown point |
| E20 | Mutation succeeds but response is lost | Idempotency key prevents duplicate; refetch resolves true state |

### 17.1 Copy guidelines

- State facts, then the next action.
- Avoid blame ("You already requested" → "You have an active request").
- No technical codes in primary copy; include a request ID only in a disclosure.
- Keep primary copy under 120 characters on mobile.

---

## 18. Accessibility

Target: **WCAG 2.1 AA** for all core flows.

| Area | Requirement |
|---|---|
| Semantics | Landmarks (`header`, `main`, `nav`), one `h1` per page, logical heading order |
| Pickup selection | `radiogroup` with `aria-labelledby`; arrow-key navigation; visible focus; selected state announced |
| Forms | Every input has a persistent visible label; errors linked with `aria-describedby`; error summary on submit |
| Live updates | `role="status"` / `aria-live="polite"` for request-state changes; do not announce every count tick; announce at meaningful thresholds |
| Countdown | `aria-live="off"` visually; separate polite announcements at 5 min, 1 min, expired |
| Dialogs | Focus trap, labelled by title, Escape closes when safe, focus returns to trigger |
| Colour | Never the only signal; status uses icon/text + colour; ≥ 4.5:1 body contrast, ≥ 3:1 large text and UI boundaries |
| Touch | ≥ 48×48 px; ≥ 8 px spacing between adjacent targets |
| Zoom | Usable at 200% zoom and 320 px width without horizontal scroll |
| Motion | Honour `prefers-reduced-motion`; no flashing |
| Screen reader | Test iOS VoiceOver and Android TalkBack on student and driver flows |
| Keyboard | Full keyboard operation of driver dashboard and admin tables |
| Language | `lang="en-NG"` or `lang="en"`; plain-language copy |

---

## 19. Performance and reliability

### 19.1 Budgets

| Metric | Budget | Measurement |
|---|---|---|
| LCP (student `/`) | ≤ 2.5 s on Slow 4G, mid-range Android | Lighthouse CI / WebPageTest |
| INP | ≤ 200 ms | Field + lab |
| CLS | ≤ 0.1 | Lighthouse |
| Initial JS (student route) | ≤ 180 KB gzip | Bundle analyzer |
| Initial JS (driver route) | ≤ 220 KB gzip | Bundle analyzer |
| Admin route | Lazy-loaded; ≤ 300 KB gzip | Bundle analyzer |
| CSS | ≤ 40 KB gzip | Build output |
| API p95 render-blocking calls | ≤ 2 per route | DevTools |
| Realtime update to paint | ≤ 500 ms | Instrumentation |
| Reconnect after network restore | ≤ 5 s | Instrumentation |

### 19.2 Techniques

- Server-render static shells; hydrate only interactive islands.
- Route-level code splitting; dynamically import admin tables and charts (none in V1).
- No web fonts on the critical path; use system font stack.
- Inline SVG icons; no icon font.
- Throttle count re-renders to at most 1 per second per point; batch summary updates.
- Use `content-visibility` sparingly; avoid layout shift from count digits (tabular numbers, fixed min-width).
- Prefetch `/status` after a request is submitted.
- Cache static assets immutably; HTML no-store.
- Avoid heavy libraries (no moment.js, no chart library in V1).

### 19.3 Reliability

- Global error boundary + route-level boundaries.
- Unhandled promise rejections reported with context, no PII.
- Service worker is **not** required in V1. If added later, it must never serve stale action responses.
- Graceful degradation: no JS → static explanation page; no realtime → polling; no network → read-only cached state.

---

## 20. Security and privacy (frontend responsibilities)

| Concern | Requirement |
|---|---|
| Tokens | Session cookies only; no tokens in `localStorage` or URLs |
| XSS | React escaping by default; no `dangerouslySetInnerHTML` with user data; strict CSP |
| CSRF | Same-site cookies + origin check; double-submit token if needed |
| PII | Do not collect student names, phone numbers, or locations beyond the fixed pickup point |
| Driver data | Show phone/email only to admins; never in student UI |
| Analytics | No PII, no precise geolocation, no session replay containing forms; hash/pseudonymize IDs |
| Error reporting | Scrub cookies, tokens, phone numbers, emails; keep request ID only |
| Open redirects | Validate `next` is a same-origin path; reject protocol-relative URLs |
| Clickjacking | `frame-ancestors 'none'` |
| Enumeration | Generic login errors; no "email not found" |
| Admin safety | Confirm destructive actions; audit reason; no bulk destructive actions in V1 |
| Device limit | Server-enforced; document bypass limitations honestly in the privacy note |

### 20.1 Privacy note (student-facing, `/help`)

> CampusRide does not ask for your name or phone number. Your request is linked to this browser so we can enforce one request every 30 minutes. We store the pickup point, request time, and status. Clearing your browser data may reset this link. If you use a shared phone, the 30-minute limit applies to the phone, not the person.

---

## 21. Analytics and observability

### 21.1 Events

| Event | When | Properties (no PII) |
|---|---|---|
| `student_landing_viewed` | `/` loaded | `hasActiveRequest`, `cooldown` |
| `student_point_selected` | Point chosen | `pointId` |
| `student_confirm_opened` | Confirmation sheet opened | `pointId` |
| `student_request_submitted` | Server confirms | `pointId`, `availableAtSubmit` |
| `student_request_failed` | Submission error | `pointId`, `errorCode` |
| `student_status_viewed` | `/status` loaded | `requestStatus`, `pointId` |
| `student_request_expired_seen` | Expiry rendered | `pointId` |
| `driver_login_succeeded` | Login success | `driverId` (pseudonymous) |
| `driver_dashboard_viewed` | Dashboard loaded | `eligiblePoints`, `hasAssignment` |
| `driver_recommendation_shown` | Card rendered | `pointId`, `available` |
| `driver_recommendation_ignored` | Ignore tapped | `pointId`, `available` |
| `driver_assignment_accept_started` | Accept tapped | `pointId`, `available` |
| `driver_assignment_accepted` | Server confirms | `pointId`, `available`, `latencyMs` |
| `driver_assignment_conflict` | 409 on accept | `pointId`, `available` |
| `driver_en_route` | Server confirms | `pointId`, `assignmentId` (pseudonymous) |
| `driver_pickup_confirmed` | Server confirms | `pointId`, `reservedCount`, `minutesSinceAccepted` |
| `driver_assignment_cancelled` | Server confirms | `pointId`, `reason` |
| `realtime_disconnected` | Connection lost | `surface`, `durationMs` |
| `admin_driver_created` | Admin creates driver | `adminId` (pseudonymous) |
| `admin_force_cancel` | Admin cancels assignment | `assignmentId`, `reason` |

### 21.2 Operational signals

- Client error rate by route.
- Realtime connection success rate and median reconnect time.
- Mutation failure rate by error code.
- API p95 latency from the browser.
- Stale-data occurrences.
- 403/401 rates for driver routes (indicates session or account issues).

### 21.3 Dashboards/alerts (pilot)

- Alert if driver accept failures (`409` + `5xx`) exceed 5% over 15 minutes.
- Alert if realtime disconnect rate exceeds 20% for 10 minutes.
- Alert if student submission failure rate exceeds 3%.

---

## 22. Testing and QA

### 22.1 Test pyramid

| Layer | Tool | Coverage |
|---|---|---|
| Unit | Vitest | Countdown math, server-clock offset, state mapping, receipt storage, validation schemas, copy mapping |
| Component | RTL + user-event | Pickup radio group, confirmation sheet, recommendation card, assignment panel, dialogs, cooldown |
| Integration | MSW + fake realtime | Full student and driver flows with mocked server and subscriptions; error and conflict paths |
| E2E | Playwright | Real browser flows across student, driver, admin; two-browser conflict; mobile viewport |
| Manual | Devices + network throttling | Low-end Android, iOS Safari, sunlight readability, flaky 3G, screen readers |

### 22.2 Critical E2E scenarios

1. **Happy path:** student selects Downhill → confirms → status shows waiting → driver logs in → sees Downhill recommended → accepts → marks en route → student sees "Driver on the way" → driver confirms pickup → student sees "Picked up" and cooldown.
2. **Cooldown:** student submits, reloads, still sees status; after expiry sees cooldown; submit is blocked until `retryAt`.
3. **Conflict:** two driver contexts accept the same recommendation; exactly one succeeds; the other sees the conflict message.
4. **Partial expiry:** mock one reserved request expiring; panel shows reduced count; pickup confirms remaining.
5. **Cancel:** driver accepts then cancels; requests return to the student's waiting state; student banner clears.
6. **Auth guards:** unauthenticated `/driver` and `/admin` redirect; inactive driver is denied; admin cannot access driver routes without role.
7. **Admin driver creation:** validation, duplicate email, success, deactivate, reactivate.
8. **Realtime loss:** disconnect subscription; banner appears; polling updates; reconnect clears banner.
9. **Clock skew:** device clock 10 minutes fast; countdown still correct.
10. **Accessibility:** axe scan on `/`, `/status`, `/driver`, `/admin/drivers`; keyboard-only driver flow.

### 22.3 Test data and time control

- Fake timers for expiry and cooldown; never wait 30 real minutes in tests.
- Seeded pickup points and driver accounts.
- MSW handlers for every error code in `ApiError`.
- Realtime mock supports snapshot push, disconnect, reconnect, and out-of-order events.

### 22.4 Definition of done (per feature)

- Acceptance criteria met.
- Unit/component/integration tests added and passing.
- Critical flow covered in Playwright if user-facing.
- No new axe critical/serious violations.
- Loading, empty, error, stale, and offline states implemented.
- Analytics events wired and verified in debug mode.
- Copy reviewed for plain language.
- Works at 360 px width and 200% zoom.
- Bundle budget unchanged or justified.

---

## 23. Delivery plan (frontend)

Timeline is an estimate; the proposal leaves it TBD. Assumes 1–2 frontend contributors.

| Phase | Duration | Deliverables |
|---|---|---|
| **0. Decisions & contracts** | 3–4 days | Confirm backend/auth, finalize API types, design tokens, route map, copy deck, test harness |
| **1. Student flow** | 1 week | `/`, `/status`, `/help`, confirmation, cooldown, receipt recovery, mocked realtime, analytics |
| **2. Driver flow** | 1 week | Login, dashboard, counts, recommendation, assignment actions, conflict handling, realtime integration |
| **3. Admin flow** | 4–5 days | Auth shell, overview, requests, assignments, drivers, activity, audit actions |
| **4. Hardening** | 1 week | Edge cases, accessibility, performance budgets, E2E suite, error tracking, pilot checklist |
| **5. Pilot support** | Ongoing | Bug fixes, copy refinement, observation sessions with drivers/students |

### 23.1 Phase gates

- Phase 0 → 1: API contract signed off by backend owner; auth approach decided.
- Phase 1 → 2: student happy path demoed on a real phone with mocked backend.
- Phase 2 → 3: two-driver conflict demo passes.
- Phase 3 → 4: admin can create/deactivate a driver and force-cancel an assignment.
- Phase 4 → pilot: E2E suite green, Lighthouse budgets met, accessibility audit passed, rollback plan documented.

---

## 24. Open decisions

| ID | Decision | Recommendation | Owner | Needed by |
|---|---|---|---|---|
| D1 | Backend and auth provider: Convex vs Supabase vs custom | Choose in Phase 0; frontend adapter isolates it | Tech lead | Phase 0 |
| D2 | Can students cancel their own request? | **No in V1.** Not in the proposal; cancellation adds cooldown ambiguity and abuse surface. Revisit after pilot. | Product | Phase 0 |
| D3 | Does early pickup reset the 30-minute cooldown? | **No.** Cooldown is 30 minutes from submission; simpler and prevents rapid re-requesting. | Product | Phase 0 |
| D4 | Should students see counts at other pickup points? | **No.** Show own point only; reduces queue-chasing and matches proposal wording. | Product | Phase 1 |
| D5 | Can drivers tap a location card to accept, or only the recommendation card? | **Recommendation card only** in V1; prevents accidental reservations | Product | Phase 2 |
| D6 | What happens if some reserved requests expire before pickup? | Assignment stays valid for remaining requests; show reduced count; auto-cancel at zero. Must be confirmed by backend. | Backend + product | Phase 0 |
| D7 | Is a driver's identity/ETA shown to students? | **No.** Only "a driver is on the way". | Product + privacy | Phase 1 |
| D8 | Admin password reset: display temp password vs email invite | Display once + copy in V1; no email infrastructure assumed | Admin owner | Phase 3 |
| D9 | Is "Ignore" persisted server-side? | **No.** Local dismissal until recommendation changes or 2 minutes. | Product | Phase 2 |
| D10 | Do we need a PWA/offline submission? | **No.** Internet required; read-only cache only. | Product | Phase 4 |
| D11 | Analytics vendor and consent approach | Self-hosted, cookieless if possible; no banner needed if no PII | Tech lead | Phase 1 |
| D12 | Final project name, logo, and brand colours | Use "CampusRide Network" and the tokens in 9.2 until assets exist | Daniel Akinwunmi & Daniel Aledare | Phase 0 |
| D13 | Exact pickup-point landmark descriptions | Confirm with students/drivers during pilot prep | Product | Phase 1 |
| D14 | Timezone and "today" boundary for admin stats | `Africa/Lagos`, 00:00 local | Backend | Phase 3 |

---

## 25. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Backend/realtime choice slips | Medium | High | Adapter layer + mocked contract; frontend proceeds independently |
| Device limit is trivially bypassed | High | Medium | Accept for V1; secondary IP/UA rate limit; document honestly |
| Drivers find the dashboard confusing under time pressure | Medium | High | Two-tap accept, large targets, pilot usability sessions |
| Real-time updates unreliable on campus network | High | High | Polling fallback, freshness labels, reconnect logic, offline read-only |
| Race conditions double-book passengers | Medium | High | Server atomic reservation, idempotency keys, disable-while-pending, conflict UX |
| Low-end phones struggle | Medium | Medium | Strict JS budgets, system fonts, no heavy libraries, real-device testing |
| Students select the wrong point | Medium | Medium | Confirmation sheet with point name, easy change before submit |
| Scope creep (payments, registration) | High | Medium | Explicit non-goals and phase gates |
| Privacy concerns about device tracking | Medium | Medium | Anonymous cookie, no fingerprinting, plain-language note, no PII |
| Admin tooling becomes a second product | Medium | Medium | Limit V1 to monitoring + driver CRUD; defer analytics/export |
| Partial reservation semantics undefined | Medium | High | Decide D6 before Phase 2; test with fake timers |
| PDF/source ambiguity in rules | Medium | Medium | This PRD records assumptions; Daniel Akinwunmi & Daniel Aledare signs off Section 24 |

---

## 26. Acceptance criteria

### 26.1 Student

- [ ] A first-time student can select one of three points and submit a request in ≤ 15 seconds on a 360 px viewport.
- [ ] No account, name, phone number, or geolocation permission is requested.
- [ ] After submission, the student sees their point, waiting count, expiry countdown, and driver-on-way status.
- [ ] Reloading the page restores the active request without allowing a duplicate.
- [ ] A second submission within 30 minutes is blocked with a clear cooldown and retry time.
- [ ] The request transitions to expired at 10 minutes and the student is told when they can request again.
- [ ] When a driver marks en route, the student at that point sees "Driver on the way" within 2 seconds under normal connectivity.
- [ ] When pickup is confirmed, the student sees "Picked up" and the cooldown.
- [ ] The flow works with keyboard, screen reader, 200% zoom, and reduced motion.

### 26.2 Driver

- [ ] A driver can sign in, see live `available` counts for all three points, and identify a recommendation when any point has ≥ 4 waiting.
- [ ] Accepting reserves exactly 4 requests and shows an active assignment; a second driver cannot accept the same passengers.
- [ ] The driver can mark en route, confirm pickup with a confirmation dialog, and cancel with a destructive confirmation.
- [ ] If an accept conflicts, the driver sees a clear message and refreshed counts; no false success is shown.
- [ ] Partial reservation is displayed accurately (e.g. "2 of 4 remaining") and pickup uses the current count.
- [ ] An inactive driver is blocked with a clear explanation.
- [ ] Counts remain usable during realtime loss via polling, with freshness clearly indicated.
- [ ] No mutation is optimistically marked successful before server confirmation.

### 26.3 Admin

- [ ] An admin can sign in and see waiting, reserved, en-route, pickups, expiries, and driver activity.
- [ ] An admin can create a driver with validation and cannot create a duplicate email.
- [ ] An admin can deactivate/reactivate a driver and reset a password.
- [ ] An admin can view requests, assignments, and the audit log with filters and pagination.
- [ ] An admin can force-cancel an assignment only with a reason, and the action is audited.
- [ ] Admin routes are inaccessible to students and drivers.

### 26.4 Non-functional

- [ ] Lighthouse mobile performance ≥ 90 on `/`; LCP ≤ 2.5 s on Slow 4G.
- [ ] Initial student JS ≤ 180 KB gzip; driver ≤ 220 KB gzip.
- [ ] No critical/serious axe violations on `/`, `/status`, `/driver`, `/admin/drivers`.
- [ ] Error boundaries cover every route; no blank screens on failure.
- [ ] Every API error code in Section 12.4 has a tested user-facing state.
- [ ] Playwright E2E suite passes in CI on Chromium mobile and desktop.
- [ ] Analytics events fire once per action with no PII.
- [ ] Privacy note is reachable from the student flow and explains the device limit.

---

## 27. Appendix

### 27.1 Pickup point copy

| ID | Display name | Short name | Landmark hint |
|---|---|---|---|
| `uphill` | Uphill / Main Gate | Uphill | Main entrance area |
| `downhill` | Downhill | Downhill | Beside the downhill park |
| `agric` | Agric | Agric | Agric road pickup |

Final landmark wording is D13.

### 27.2 Error copy examples

| Code | UI copy |
|---|---|
| `DEVICE_COOLDOWN` | "You can request again at {time}." |
| `ACTIVE_REQUEST_EXISTS` | "You already have an active request." |
| `RATE_LIMITED` | "Too many attempts. Try again in {n} minutes." |
| `ASSIGNMENT_CONFLICT` | "Another driver just accepted these passengers. Counts have been refreshed." |
| `NO_ELIGIBLE_PASSENGERS` | "Demand changed. This point no longer has 4 waiting passengers." |
| `ASSIGNMENT_STATE_INVALID` | "This assignment changed. Please review the latest status." |
| `FORBIDDEN` | "Your account is inactive. Contact the Daniel Akinwunmi & Daniel Aledare administrator." |
| `NETWORK` | "Connection problem. Check your internet and try again." |
| `SERVER` | "Something went wrong on our side. Try again. Reference: {requestId}" |

### 27.3 Source traceability

| Proposal section | Frontend sections |
|---|---|
| 1. Overview | 1, 2, 8 |
| 2. Problem & solution | 2, 3, 9 |
| 3. How it works | 4, 10 |
| 4. Key operating rules | 7, 15, 17 |
| 5. MVP scope | 5, 8, 10 |
| 6. V2 improvements | 3.3, 5.2 |
| 7. Technology | 6, 11, 12, 13 |
| 8. Development & testing | 22, 23 |
| 9. Expected impact | 3.2, 21 |
| 10. Open points | 24 |

---

**End of document.**
