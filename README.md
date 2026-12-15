# CampusRide Network

Next.js and Convex manage student queues, four-passenger driver assignments and the administrator dashboard.

## Development

See [Backend setup, security and verification](BACKEND.md) for the environment variables, authentication, simulation, test evidence and deployment procedure. Use Node 24 and npm. Without a deployment URL, the original empty preview remains available.

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run dev
```

## Data flow

The Next.js gateway authenticates cookie-based writes. Convex verifies signed identities for live queries. Each offer authorizes one driver to reserve four passengers. A pickup needs at least three still-valid reservations. All state transitions run in Convex mutations.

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

## Design notes

- Hand-written CSS design system in `app/globals.css`; no Tailwind or shadcn/ui.
- Next.js 16 App Router, React 19, TypeScript strict.
- Route protection uses `proxy.ts` (the Next.js 16 rename of `middleware.ts`).
- Visual direction is an interpretation of the supplied reference image.


## Credits

- **Daniel Akinwunmi** ? Frontend
- **Daniel Aledare** ? Backend
- **December 2026**
