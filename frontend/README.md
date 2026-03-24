# Frontend (Next.js App Router)

Stack:
- Next.js (App Router)
- Tailwind CSS
- shadcn/ui
- TanStack Query
- Recharts

## Quick start

1. Install dependencies
   - `npm install`
2. Copy env
   - `.env.example` -> `.env.local`
3. Run dev server
   - `npm run dev`

## Dev security baseline

- Login page does not pre-fill demo credentials.
- Use real DB-backed credentials from FastAPI (`auth_users`).
- Do not use weak shared credentials such as `admin123`.

## Key paths

- `app/` App Router pages
- `app/api/` BFF proxy routes to FastAPI
- `app/providers.tsx` TanStack Query provider
- `components/ui/` shadcn-style UI components
- `lib/apiClient.ts` browser client for BFF routes
- `proxy.ts` auth and role gate
- `next.config.ts` dev origins + Next config

## Demo routes

- `/login`
- `/dashboard` (protected)
- `/work-orders` (protected)
- `/history/lot-images` (protected)
- `/sfavi-killer-lot` (protected)
- `/admin` (admin role required, user management UI)

## Admin user management

The `/admin` page calls BFF routes:
- `GET /api/auth/users`
- `POST /api/auth/users`
- `PATCH /api/auth/users/:username/role`
- `PATCH /api/auth/users/:username/status`
- `DELETE /api/auth/users/:username`
- `POST /api/auth/users/:username/reset-password`
- `GET /api/auth/audit-logs`
- `GET /api/work-orders`
- `POST /api/work-orders`
- `PATCH /api/work-orders/:id/status`
- `PATCH /api/work-orders/:id/assignee`
- `DELETE /api/work-orders/:id`
- `POST /api/historydetails/query`
- `GET /api/historydetails/lot-images/processes`
- `GET /api/historydetails/lot-images/filters`
- `GET /api/historydetails/lot/:lotId/history`
- `GET /api/historydetails/assembly/:assyNum/history`
- `GET /api/sfavi-killer-lot/processes`
- `GET /api/sfavi-killer-lot/categories`
- `GET /api/sfavi-killer-lot/hold-lots`
- `GET /api/sfavi-killer-lot/release-lots`
- `GET /api/sfavi-killer-lot/hold-lot/:lotId`
- `GET /api/sfavi-killer-lot/release-lot/:lotId`
- `GET /api/sfavi-killer-lot/lot/:lotId/images`
- `GET /api/sfavi-killer-lot/defect-actions`
- `GET /api/sfavi-killer-lot/defect-actions/keys`
- `GET /api/sfavi-killer-lot/defect-actions/low-fpy`

These proxy to FastAPI auth-admin endpoints and require an admin access token cookie.
When a user is marked `must_change_password`, `proxy.ts` blocks `/admin` access and redirects to `/dashboard` for password update.
