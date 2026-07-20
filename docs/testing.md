# Testing

## What's covered, and why this split

| Layer | Tool | Location | What it verifies |
|---|---|---|---|
| Unit | Vitest | `backend/tests/unit/` | KPI formulas, anomaly detection, trend classification, forecasting — pure functions, no I/O |
| API/integration | Vitest + Supertest | `backend/tests/api/` | Auth, RBAC, real endpoints against the real (seeded) database |
| End-to-end | Playwright | `tests/e2e/` | Full browser flows against the real frontend + backend, no mocks |

Unit tests run in milliseconds and pin down the formulas in
[kpi-formulas.md](kpi-formulas.md) exactly — every formula in
`backend/src/analytics/kpi.ts` has a corresponding assertion, including
edge cases (division by zero, zero-baseline growth, OEE with a zero
component). API tests exercise the actual Express app and Prisma client
against the generated dataset, so they catch issues unit tests structurally
can't — like the date-range-anchoring bug caught during this build (see
[analytics.md](analytics.md)). E2E tests are the only layer that would
catch a frontend/backend contract mismatch or a broken navigation link.

## Running tests

```bash
npm run test                 # backend unit + API tests (Vitest)
npm run test:e2e             # Playwright E2E (starts both dev servers if not already running)
npx playwright show-report   # view the last E2E HTML report
```

```bash
cd backend && npx vitest run           # same as npm run test
cd backend && npx vitest               # watch mode
```

## Current coverage

- **34 unit tests** (`kpi.test.ts`: 25, `anomalies.test.ts`: 9) — every KPI
  formula and every anomaly/trend/forecast function, including documented
  edge cases.
- **15 API tests** (`auth.test.ts`: 8, `dashboard.test.ts`: 7) — login
  (success/failure/validation), `/auth/me`, RBAC on an admin route (both
  allow and deny cases), dashboard KPIs with real data, an out-of-dataset
  date range returning a valid empty shape rather than erroring,
  production trends, AI insights shape, and pagination validation.
- **E2E: configured, spec suite currently empty.** `tests/e2e/` holds the
  Playwright config and runner (`npm run test:e2e`), but no `.spec.ts`
  files are committed in this pass. An earlier golden-path spec (login →
  dashboard → filter → analytics → machines → quality → alerts → AI
  insights → reports → logout, plus RBAC-at-the-UI-level and an
  invalid-login case) was written and passing during development; adding
  it back is the natural next step before relying on this layer.

The unit and API tests above pass at the time of writing; re-run them
after any change to `backend/src/analytics/`, `backend/src/services/`, or
navigation/auth in the frontend.

## Data validation

```bash
npm run data:validate
```

`scripts/data-generator/validate.ts` checks the generated dataset for
referential integrity (every foreign key resolves) and basic plausibility
(no negative quantities, accepted ≤ produced, dates within the configured
range). Run this after any change to the data generator, before trusting
its output.

## What isn't covered (known gap)

Frontend component/unit tests (e.g. React Testing Library around
individual components) aren't included — the Playwright E2E suite
exercises the same components through real user flows, which was judged
higher-value for the time available than isolated component tests for a
dashboard-heavy UI where the interesting bugs tend to be at the
API-contract or navigation level, not inside a single component's
render logic.
