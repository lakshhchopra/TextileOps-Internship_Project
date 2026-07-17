# Synthetic Data Generation

## Disclaimer

Everything this generator produces is **synthetic demonstration data**. It
is not scraped from, or claimed to represent, Sangam Ventures Limited or
any real company's operations. Plant names are explicitly labeled as
synthetic clusters ("Plant A — Bhilwara Cluster", etc.) specifically so
they read as demonstration entities, not real facilities. See
`scripts/data-generator/catalogs.ts` for every static reference list used.

## Running it

```bash
npm run data:generate          # demo scale (default), ~170K rows, ~30s
npm run data:generate:demo     # same, explicit
npm run data:generate:full     # full spec scale, ~8-10x larger, much slower
```

Configuration is via environment variables (see `.env.example`):

```
DATA_START_DATE=2018-01-01
DATA_END_DATE=2025-12-31
DATA_SEED=20261005
DATA_SCALE=demo    # demo | medium | full
```

The same seed always produces byte-identical data
(`scripts/data-generator/rng.ts` is a seeded mulberry32 PRNG — no
`Math.random()` anywhere in the generator).

## Why "demo" scale instead of the spec's 500K+ rows per table

The spec itself anticipates this (section 73, "Data Scale Strategy"): "If
the environment cannot practically store millions of rows in Supabase
during development... implement two modes." This repo takes that further —
`SCALES.demo` / `SCALES.medium` / `SCALES.full` in
`scripts/data-generator/config.ts` are three points on the same continuum,
using the identical generator code. Demo scale targets ~170K total
transactional rows — large enough that every chart, KPI and AI insight is
computed from genuinely non-trivial data, small enough to generate, seed
and query in seconds on a laptop without needing database infrastructure.
Full scale multiplies master-data counts (plants, lines, machines,
products) by roughly 2-3x and samples transactional tables at much higher
frequency, intended for a real Postgres/Supabase instance.

## The simulation model

This is not random noise with plausible-looking column names — the
generator runs a **day-by-day chronological simulation**
(`scripts/data-generator/productionCycle.ts`) that carries state forward,
so the causal chains the spec calls for actually hold in the data:

### Machine health → downtime → production → cost

Each machine has a `healthScore` (0-100) that decays slowly over time and
drops sharply after a mechanical/electrical failure. Downtime probability
for a given line-day is a function of the *current* health score of the
machine running that day (`downtimeProb = scale.downtimeRate * (0.5 +
healthRisk * 1.3) * ...`) — a machine that just failed is more likely to
fail again soon, matching real equipment behavior, until a maintenance
event resets it.

### Maintenance → health → downtime reduction

Preventive maintenance fires on a jittered interval
(`machine.maintenanceIntervalDays * random(0.8-1.3)`) and immediately
raises `healthScore`. Corrective maintenance fires reactively, ~50% of the
time after a mechanical/electrical failure, and raises health further. The
net effect: lines with frequent preventive maintenance show measurably
lower downtime and higher efficiency in the resulting data, exactly as
[kpi-formulas.md](kpi-formulas.md)'s availability/MTBF formulas expect.

### Production → raw material consumption → inventory → cost

Every `ProductionRecord` consumes a raw material appropriate to its
process type (spinning consumes fiber, dyeing consumes dye chemicals,
stitching consumes trim/packaging — see `PROCESS_TO_RAW_CATEGORY` in
`productionCycle.ts`), draws down that material's `InventoryItem.currentStock`,
and the consumed quantity × unit cost feeds directly into
`ProductionRecord.productionCost`. Finished-goods stock is credited from
`acceptedQuantity`, not `producedQuantity` — rejects never reach inventory.

### Poor machine condition → quality issues → rejected production

`qualityFactor` (the accepted/produced ratio) is reduced by the same
`healthRisk` term that drives downtime, so a struggling machine shows up
in both the downtime trend *and* the quality trend for the same period —
the AI insights engine (`backend/src/ai/insights.ts`) can and does surface
both as correlated findings.

### The 8-year story

`storyProgress(date)` (0→1 across the configured date range) drives a
general efficiency/quality improvement trend, and two configurable
"setback years" (`SETBACK_YEAR_OFFSETS = [2, 5]`, i.e. roughly year 3 and
year 6 of an 8-year range) deliberately degrade the trend — a cotton-season
problem, an equipment strain event — so the history isn't a suspiciously
smooth monotonic improvement. `assets/results/production-trend.png` shows
the resulting shape: overall upward trajectory with two visible dips.

## Generator modules

| File | Responsibility |
|---|---|
| `rng.ts` | Seeded PRNG + statistical helpers (normal, weighted pick, shuffle) |
| `config.ts` | Scale presets, date range, story/setback logic |
| `catalogs.ts` | Static reference data (plants, products, materials, regions, names) |
| `ids.ts` | Deterministic in-memory id generation (no DB round-trip needed) |
| `masterData.ts` | Plants, departments, lines, machines, products, materials, suppliers, customers, employees, warehouses |
| `productionCycle.ts` | The day-by-day simulation: production, telemetry, downtime, maintenance, quality, inventory |
| `commerce.ts` | Purchasing, sales, shipments, cost records, energy, attendance, alerts (derived from the cycle's own anomalies) |
| `index.ts` | Orchestrator: generates in memory, then batch-inserts into SQLite via Prisma |
| `chartSvg.ts`, `generate-assets.ts` | Renders the committed `assets/results/` charts and CSV/JSON exports from the finished dataset |

## Validating the generated data

```bash
npm run data:validate
```

Runs referential-integrity and plausibility checks (row counts, no
orphaned foreign keys, value ranges) — see [testing.md](testing.md).
