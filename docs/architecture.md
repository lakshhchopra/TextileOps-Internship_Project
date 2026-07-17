# Architecture

## Overview

TextileOps Intelligence is a monolithic full-stack application with clear
internal separation of concerns, deliberately *not* split into
microservices — the brief explicitly calls for "a well-architected
monolithic full-stack application... backed by Supabase/PostgreSQL," and a
project this size gains nothing from distributed-systems overhead.

```
Production Systems / ERP / MES / Manual Inputs / IoT (synthetic)
        |
        v
scripts/data-generator  (seeded simulation, causal relationships)
        |
        v
PostgreSQL / SQLite  (Prisma schema, backend/prisma/schema.prisma)
        |
        v
Node.js + Express API  (backend/src)
   - auth (JWT, 6-role RBAC)
   - analytics services (Prisma aggregation -> KPI formulas)
   - AI insights engine (deterministic, offline-capable)
   - admin, reports, data-import, data-quality
        |
        v
React 18 + TypeScript SPA  (frontend/src)
   - TanStack Query (server state, caching)
   - Recharts (charts, dataviz-skill validated palette)
   - Zustand (client state: auth session, filters, theme)
        |
        v
Dashboards / Reports / Alerts (browser)
```

## Why these choices

- **Prisma + SQLite for local dev, Postgres/Supabase for production.** The
  schema (`backend/prisma/schema.prisma`) is Postgres-compatible; switching
  `datasource.provider` to `postgresql` and pointing `DATABASE_URL` at a
  Supabase connection string is the only change needed. See
  [database.md](database.md) for the full rationale and the parallel
  hand-written Postgres DDL in `database/migrations/`.
- **JWT auth today, Supabase Auth-shaped.** No real Supabase project was
  available during this build. The backend's auth service
  (`backend/src/services/authService.ts`) issues its own JWTs against a
  `User` table that mirrors what `auth.users` + a `profiles` table would
  look like under Supabase Auth, so swapping the implementation later is a
  service-layer change, not a schema or frontend change.
- **A deterministic analytics/AI engine, not a thin wrapper over an LLM
  API.** `backend/src/analytics/` and `backend/src/ai/insights.ts`compute
  every KPI, anomaly, trend and recommendation from the actual rows in the
  database using documented formulas ([kpi-formulas.md](kpi-formulas.md))
  and statistical methods ([ai-engine.md](ai-engine.md)). The app works
  fully offline. An LLM can be layered on top later purely for prose
  narration of numbers that are already correct — never for the numbers
  themselves.
- **One source of truth.** The same KPI formula library
  (`backend/src/analytics/kpi.ts`) is imported by both the live API and the
  static asset generator (`scripts/data-generator/generate-assets.ts`), so
  the dashboard, the AI insights, the exported reports and the committed
  `assets/results/` charts can never silently disagree.

## Directory layout

```
backend/           Express API, Prisma schema, backend tests
frontend/           React SPA
database/            Postgres DDL + RLS for Supabase deployment
scripts/data-generator/  Synthetic data simulation + asset generation
data/                Generated dataset summaries (gitignored except metadata)
assets/results/        Committed chart PNGs + KPI CSV/JSON exports
docs/                This documentation set
tests/e2e/             Playwright end-to-end tests
```

## Request lifecycle (example: GET /api/dashboard)

1. Frontend `useDomainQuery` hook (TanStack Query) requests
   `/api/dashboard?preset=90d&plantId=...`.
2. Express applies `helmet`, CORS, rate limiting, then `requireAuth`
   (verifies the JWT, attaches `req.user`).
3. `analyticsControllers.dashboard` resolves the date range via
   `resolveFilters()` — anchored on the dataset's own latest record, not
   wall-clock time (see [data-generation.md](data-generation.md) for why
   that distinction matters).
4. `dashboardService.getExecutiveDashboard()` runs parallel Prisma queries,
   aggregates rows in JS (bucketing by day/week/month depending on range
   length — see `backend/src/analytics/bucket.ts`), and calls the pure KPI
   formula functions.
5. JSON response is cached client-side by TanStack Query (60s stale time)
   and rendered with Recharts.

## Known limitations

See the README's "Known Limitations" section for the full list (CSV import
validates but doesn't commit rows to live tables; PDF/Excel export isn't
implemented, only CSV; Supabase Auth/RLS aren't wired to a real project).
