# CampusRide Network

Next.js and Convex manage student queues, four-passenger driver assignments and the administrator dashboard.

## Development

Use Node 24 and run `npm ci`. Without deployment settings, `npm run dev` opens the empty preview at http://localhost:3000.

1. Configure a development deployment with `npx convex dev` in one terminal. The CLI writes the deployment URL to `.env.local`. For a self-hosted instance, use Convex's self-hosted URL and admin key settings instead.
2. Generate a unique secret with `openssl rand -hex 32`. Set the same `RIDE_SECRET` in Next.js (`.env.local`) and the Convex deployment environment. Never expose it as a public variable. Back it up securely. Changing it invalidates device identities, session lookups and password hashes.
3. On an empty database, export `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) in a private shell and run `npm run bootstrap` once. Unset both afterwards. This calls an internal mutation with a password hash.
4. Run `npm run dev`. Sign in at `/admin/login`, create driver accounts, then use separate browser profiles for each student and driver.

Run `npm test`, `npm run typecheck` and `npm run build` before release.

## Data flow

The same-origin Next.js endpoint at `/api/ride` hashes credentials with scrypt and uses HTTP-only cookies. Convex validates the server secret, session and role. The public revision query signals changes over WebSocket. Hooks then refresh authorized snapshots through the endpoint. Queue state changes and replay records commit together. Cron jobs reconcile expiry every minute and prune old replay keys hourly.

The pilot uses UTC for daily totals. Admin history filters and paginates in memory. Add indexed history pagination and edge rate limits before scaling beyond the pilot. The original handoff describes the business rules.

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

## Deployment

Deploy Convex functions to the intended environment first. Configure the matching server-only `RIDE_SECRET` in both services and `NEXT_PUBLIC_CONVEX_URL` in Next.js before building. Use HTTPS and a browser-accessible Convex URL. Initialize a separate admin for each fresh database. Keep deployment keys out of the browser and source control.

## Design notes

- Hand-written CSS design system in `app/globals.css`; no Tailwind or shadcn/ui.
- Next.js 16 App Router, React 19, TypeScript strict.
- Route protection uses `proxy.ts` (the Next.js 16 rename of `middleware.ts`).
- Visual direction is an interpretation of the supplied reference image.
