# Analytics Engine

## Design

All analytics are computed server-side, on demand, from the live database
— there are no precomputed/cached KPI tables and no hardcoded numbers
anywhere in `backend/src/services/*.ts` or the frontend. See
[kpi-formulas.md](kpi-formulas.md) for every formula.

```
Prisma query (filtered by date range + plant/line/machine)
        |
        v
Raw rows (selected columns only, via Prisma `select`)
        |
        v
JS aggregation (backend/src/analytics/bucket.ts: day/week/month bucketing)
        |
        v
Pure KPI formula functions (backend/src/analytics/kpi.ts)
        |
        v
JSON response -> TanStack Query cache -> Recharts
```

## Why aggregate in JS instead of SQL `GROUP BY date_trunc(...)`

SQLite (used for local development) has no `date_trunc` equivalent, and
Prisma's `groupBy` only groups on exact column values, not
truncated/bucketed dates. Rather than writing raw SQL that would behave
differently between SQLite and Postgres, every trend endpoint fetches the
date-filtered rows (selecting only the columns the KPI formulas need) and
buckets them in `backend/src/analytics/bucket.ts`, which picks day/week/
month bucket size automatically based on the span
(`pickBucketSize`). At demo scale this is fast (the largest single fetch,
all `ProductionRecord`s in an "All Time" range, is ~37K rows) and behaves
identically on both database engines.

## Date range resolution

Every analytics endpoint accepts `preset` (`7d`/`30d`/`90d`/`6m`/`1y`/`3y`/
`5y`/`all`) or explicit `startDate`/`endDate`. Presets resolve against the
**dataset's own latest record**, not the real wall-clock date
(`backend/src/services/filters.ts: getDatasetReferenceDate()`) — this
matters because the synthetic dataset's calendar (e.g. ending
2025-12-31) will typically be in the past relative to whenever the app is
actually run. This was a real bug caught during integration testing: see
the git history for `backend/src/services/filters.ts`.

Every overview endpoint also computes the **immediately preceding period
of equal length** (`priorStartDate`/`priorEndDate`) so growth/trend
percentages are always period-over-period comparisons, not comparisons
against an arbitrary fixed baseline.

## Anomaly detection

`backend/src/analytics/anomalies.ts: detectZScoreAnomalies()` — flags
points in a series more than *N* standard deviations from the series
mean (default threshold 2.5, relaxed to 2.0 for downtime/defect-rate
series where the AI insights engine wants to be more sensitive). This is
a standard, explainable technique appropriate for the size of series this
app deals with (weekly/monthly buckets over a period), and avoids the
false confidence of a more "sophisticated"-sounding method that wouldn't
actually be validated against real labeled anomalies.

## Trend classification

`classifyTrend()` fits a simple linear regression to a series, normalizes
the slope by the series mean to get a period-over-period percentage, and
classifies:

- **volatile** if the coefficient of variation exceeds 0.35 (checked
  before slope, since a wildly swinging series shouldn't be called
  "stable" just because it nets out flat)
- **stable** if the normalized slope is under 3%
- **improving** / **declining** otherwise, accounting for `higherIsBetter`
  (rising downtime is "declining", rising efficiency is "improving")

## Forecasting

`linearForecast()` extrapolates the same linear fit forward *N* periods.
This is intentionally the simplest defensible method, not a
sophisticated time-series model (ARIMA, Prophet, etc.) — because an
unsophisticated method that's honestly labeled is more trustworthy than a
complex one presented without the data and tuning it would actually need
to be reliable. Every surface that shows a forecast
(`AiInsights.tsx`, `assets/results/forecast.png`) labels it explicitly as
a "linear trend estimate," per the spec's own instruction: "Do not
pretend a basic forecast is highly accurate."

## Where to find each domain's analytics

| Domain | Service | Key KPIs |
|---|---|---|
| Executive dashboard | `dashboardService.ts` | Production, efficiency, revenue, cost, savings, downtime, quality, alerts |
| Production | `productionService.ts` | Achievement %, production/hour, by-line breakdown |
| Quality | `qualityService.ts` | Rejection rate, first pass yield, defect distribution |
| Downtime | `downtimeService.ts` | MTBF, MTTR, availability, by-reason breakdown |
| Machines | `machineService.ts` | Health score, availability, anomaly count, maintenance cost |
| Maintenance | `maintenanceService.ts` | Preventive %, total cost, avg downtime/event |
| Sales | `salesService.ts` | Revenue, AOV, gross margin, by-region/segment, top products |
| Inventory | `inventoryService.ts` | Stock value, turnover, days of inventory, stock-out risk |
| Cost | `costService.ts` | Total cost, cost/unit, by-category |
| Energy | `energyService.ts` | Consumption, cost, energy/unit output |
| Supply chain | `supplyChainService.ts` | On-time delivery %, spend, top suppliers |
| Alerts | `alertService.ts` | Open/acknowledged/resolved/critical counts |
