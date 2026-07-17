# Database

## Engine

- **Local development:** SQLite via Prisma (`backend/prisma/dev.db`), zero
  setup, used by every `npm run dev`/test command in this repo.
- **Production target:** PostgreSQL via Supabase. `database/migrations/0001_init.sql`
  is a hand-written Postgres DDL mirroring the Prisma schema, with native
  enums, indexes and starter Row Level Security policies — apply it to a
  Supabase project and point `DATABASE_URL`/`SUPABASE_*` env vars at it.

Prisma's SQLite connector doesn't support native enums or arrays, so every
status/type/role/category column in `schema.prisma` is a plain `String`,
validated at the application boundary (`backend/src/validators`, zod
schemas on controllers) rather than by the database. The Postgres DDL
upgrades these to real `CHECK`-constrained enums.

## Why Prisma generates its own migration but Postgres has a hand-written one

`prisma migrate dev` only works against the schema's configured provider
(`sqlite` here). Rather than maintaining two Prisma schemas, this project
treats `schema.prisma` as the single TypeScript-facing model and
`database/migrations/0001_init.sql` as the deployment-ready Postgres
equivalent, kept in sync manually. When you're ready to point this at a
real Supabase project: switch the datasource provider to `postgresql`,
apply the SQL file via the Supabase SQL editor or `psql`, then run
`prisma db pull` to confirm the generated client matches.

## Schema summary (26 models)

| Domain | Models |
|---|---|
| Identity | `User`, `AuditLog` |
| Org structure | `Plant`, `Department`, `ProductionLine`, `Machine`, `MachineTelemetry`, `Warehouse`, `Employee`, `AttendanceRecord` |
| Products & materials | `Product`, `RawMaterial`, `InventoryItem`, `InventoryMovement` |
| Production | `ProductionRecord`, `DowntimeEvent`, `MaintenanceRecord`, `QualityInspection` |
| Procurement | `Supplier`, `PurchaseOrder`, `PurchaseOrderLine` |
| Sales | `Customer`, `SalesOrder`, `SalesOrderLine`, `Shipment` |
| Cost & energy | `CostRecord`, `EnergyRecord` |
| Operations | `Alert`, `DataImport` |

Every transactional table carries the foreign keys needed to answer the
brief's causal questions directly with a `WHERE`/`JOIN` — e.g.
`ProductionRecord` links to `Machine`, so "did low machine health cause
this quality drop" is a join, not a guess.

## Indexing strategy

Indexes are placed on every column a dashboard filters or sorts by: date
columns on all transactional tables (for range queries), foreign keys used
in `groupBy`, and a few compound indexes (`[plantId, date]`,
`[machineId, date]`) for the hottest query shapes in
`backend/src/services/*.ts`. SQLite and Postgres both use these identically
since they're declared in `schema.prisma`.

## Seeding vs. data generation

Two distinct scripts, deliberately kept separate:

- **`backend/prisma/seed.ts`** — identity data only (6 demo user accounts,
  one per role). Safe to re-run (`upsert`); never touches business data.
- **`scripts/data-generator/index.ts`** — the full synthetic operational
  dataset (production, sales, machines, etc). Destructive: it clears all
  operational tables before each run so the dataset stays internally
  consistent with the current seed/config. See
  [data-generation.md](data-generation.md).

## Why SQLite could hold the full synthetic dataset here

At demo scale (~174K rows, see [data-generation.md](data-generation.md)),
a single SQLite file comfortably handles every query this app issues,
including full-table scans for the asset generator. The spec's "Data Scale
Strategy" (section 73) explicitly anticipates environments where seeding
millions of rows into a live Postgres instance isn't practical during
development — demo-scale SQLite plus full-scale-capable generator code is
this project's answer to that: `DATA_SCALE=full` targets ~8-10x the row
counts and is designed to run the same way against Postgres once
connected.
