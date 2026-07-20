# API Reference

Base URL: `http://localhost:5000/api` (dev). All routes except
`/auth/login` and `/auth/register` require `Authorization: Bearer <JWT>`.

## Conventions

- **Date range filters** (most GET endpoints): `preset` (`7d|30d|90d|6m|1y|3y|5y|all`)
  or `startDate`/`endDate` (ISO dates). Defaults to `90d`, anchored on the
  dataset's own latest record (see [analytics.md](analytics.md)).
- **Scope filters**: `plantId`, `departmentId`, `productionLineId`,
  `machineId`, `productId` — all optional, combinable.
- **Pagination** (list endpoints): `page` (default 1), `pageSize` (default
  25, max 200), `sortBy`, `sortDir` (`asc|desc`).
- **Errors**: `{ "error": { "message": string, "details"?: unknown } }`
  with an appropriate HTTP status (400 validation, 401 unauthenticated,
  403 forbidden, 404 not found, 409 conflict, 500 server error).

## Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/login` | — | `{ email, password }` → `{ token, user }` |
| POST | `/auth/register` | — | Self-service signup, always role `VIEWER` |
| GET | `/auth/me` | any | Current user |

## Dashboard & domain analytics

Each domain below follows the same pattern: `GET /<domain>` returns
`{ kpis, trend, ...breakdowns }`; most also expose `GET /<domain>/records`
for the paginated underlying rows (production, quality, downtime,
maintenance, sales, inventory, supply-chain/purchase-orders).

| Path | Description |
|---|---|
| `GET /dashboard` | Executive KPI cards + 6 trend series |
| `GET /production`, `/production/records` | Achievement %, production/hour, by-line |
| `GET /quality`, `/quality/records` | Rejection rate, FPY, defect distribution |
| `GET /downtime`, `/downtime/records` | MTBF, MTTR, availability, by-reason |
| `GET /machines`, `/machines/records`, `/machines/:id/telemetry` | Health, availability, telemetry series |
| `GET /maintenance`, `/maintenance/records` | Preventive %, cost |
| `GET /sales`, `/sales/records` | Revenue, AOV, margin, region/segment, top products |
| `GET /inventory`, `/inventory/records` | Stock value, turnover, low-stock items |
| `GET /costs` | Total cost, cost/unit, by-category |
| `GET /energy` | Consumption, cost, energy/unit |
| `GET /supply-chain`, `/supply-chain/purchase-orders` | On-time delivery, supplier spend |
| `GET /alerts`, `GET /alerts/summary` | Paginated alerts + counts |
| `PATCH /alerts/:id` | `{ status: 'ACKNOWLEDGED'\|'RESOLVED' }` — requires `MANAGER`+ |
| `GET /ai-insights` | Full `AiInsightsReport` (see [ai-engine.md](ai-engine.md)) |

## Reports

| Path | Description |
|---|---|
| `GET /reports/executive` | Combined KPI + AI summary. `?format=csv` for a CSV download |
| `GET /reports/operational` | Detailed production/downtime/quality/maintenance rows. `?format=csv` |

## Data quality & import

| Path | Description |
|---|---|
| `GET /data-quality` | Completeness/uniqueness/validity/consistency/timeliness scores, computed live |
| `POST /data-import/preview` | `multipart/form-data`: `file` (CSV), `entityType` (`production\|quality\|sales\|inventory`). Validates, returns preview + errors |
| `POST /data-import/:id/confirm` | Marks a validated import as `IMPORTED` — requires `ANALYST`+ |
| `GET /data-import/history` | The current user's past imports |

## Admin (requires `ADMIN`+ unless noted)

| Path | Description |
|---|---|
| `GET /admin/users`, `POST /admin/users`, `PATCH /admin/users/:id` | User CRUD + role/active-status changes |
| `GET /admin/audit-logs` | Paginated audit trail |
| `GET /admin/plants`, `/admin/machines`, `/admin/products` | Requires `ANALYST`+ |
| `GET /admin/data-sources` | Requires `ANALYST`+ — conceptual ingestion source status |

## RBAC

Six roles, highest to lowest privilege: `SUPER_ADMIN`, `ADMIN`, `ANALYST`
/`MANAGER` (equal rank, different function), `OPERATOR`, `VIEWER`. Enforced
by `backend/src/middleware/auth.ts: requireRole(minimumRole)` on each
route; see `backend/src/utils/roles.ts` for the rank table. Verified by
`backend/tests/api/auth.test.ts` (e.g. a `VIEWER` gets 403 on
`/admin/users`; an `ADMIN` gets 200).
