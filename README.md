# CampusRide Network — Frontend

A production-shaped frontend for the CampusRide Network pilot: students join a
live pickup queue, drivers accept four-passenger recommendations, and
administrators run the operation from one dashboard.

The UI is complete. The backend is **not** connected yet. Everything the
frontend needs from Convex is specified in
[`FRONTEND_HANDOFF_PRD.md`](./FRONTEND_HANDOFF_PRD.md), and all data access goes
through typed adapters in `lib/api/`.

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

The app runs without any backend configuration. With `NEXT_PUBLIC_CONVEX_URL`
unset, every screen renders its real empty/loading/error state and a banner
explains that the live service is not connected. There is no seeded data,
demo account, or simulated database.

Production check:

```bash
npm run build
npm start
```

Type check:

```bash
npm run typecheck
```

## Becomes live when

The frontend is intentionally standalone until a Convex deployment exists. To
connect it:

1. Implement the schema and functions described in
   [`FRONTEND_HANDOFF_PRD.md`](./FRONTEND_HANDOFF_PRD.md) §5.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_CONVEX_URL` to the deployment URL.
4. Bind `lib/api/student.ts`, `lib/api/driver.ts`, `lib/api/admin.ts`, and
   `lib/realtime/provider.tsx` to the generated Convex functions.

No page or component imports `convex/react`; that boundary is deliberate.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Student landing, pickup choice, request card, live demand |
| `/status` | Current request, cooldown, or empty state |
| `/help` | How it works, pickup points, fair-use rules, privacy |
| `/driver/login` | Driver sign-in |
| `/driver` | Driver dashboard and active assignment |
| `/admin/login` | Administrator sign-in |
| `/admin` | Operations overview |
| `/admin/requests` | Request log with filters and search |
| `/admin/assignments` | Assignment log with force-cancel |
| `/admin/drivers` | Driver account management |
| `/admin/activity` | Activity log |

## How the frontend is wired

```
pages/components        presentation only
hooks/use-api.ts        async query state: { data, loading, error, refresh }
lib/api/*               the only backend boundary
lib/realtime/*          Convex provider + typed channel names
types/api.ts            all exchanged shapes and error codes
```

Business rules the backend must enforce — 30-minute device cooldown, 30-minute
request expiry via scheduled functions, and atomic four-passenger reservation —
are documented with the full contract in
[`FRONTEND_HANDOFF_PRD.md`](./FRONTEND_HANDOFF_PRD.md) §3–§5.

The only value the browser persists is the non-sensitive student receipt
`campusride.activeRequest.v1`. It is a reload hint, never the source of truth.

## Structure

```
app/                       routes and layouts
components/                shell, icons, modals, marketing sections
hooks/                     query state, server-clock countdown, toasts
lib/
  api/                     student, driver and admin adapters (stubs)
  auth/                    cookie names and readable session hint
  device/                  request receipt storage
  realtime/                Convex provider boundary and channels
  constants.ts             pickup points, limits, empty aggregates
  format.ts                dates, durations, pluralisation
types/api.ts               backend-agnostic contract
proxy.ts                   route protection shell (Next.js 16 proxy convention)
```

## Deployment

Vercel builds this repo as a standard Next.js app. Add
`NEXT_PUBLIC_CONVEX_URL` in the project environment variables only after the
Convex deployment exists. See the handoff PRD §6.4 for the full checklist and
the rollback procedure.

## Design notes

- Hand-written CSS design system in `app/globals.css`; no Tailwind or shadcn/ui.
- Next.js 16 App Router, React 19, TypeScript strict.
- Route protection uses `proxy.ts` (the Next.js 16 rename of `middleware.ts`).
- Visual direction is an interpretation of the supplied reference image.
