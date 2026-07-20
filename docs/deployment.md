# Deployment

## Current state: local-first, Supabase-ready

This build runs entirely locally (SQLite + two Node dev servers) because
no Supabase project credentials were available during development. The
schema, environment variables and backend code are structured so that
pointing this at a real Supabase/Postgres project is a configuration
change, not a rewrite. This page covers both the local setup you already
have and the steps to move to production.

## Local development (current)

```bash
npm install                        # installs all workspaces
cp .env.example backend/.env       # fill in JWT_SECRET etc. (SQLite defaults work as-is)
npm run db:migrate --workspace=backend
npm run db:seed --workspace=backend     # 6 demo user accounts
npm run data:generate                   # ~404K rows, 10 years of synthetic operational data, ~2-3 min
npm run dev:backend                     # http://localhost:5000
npm run dev:frontend                    # http://localhost:5173 (separate terminal)
```

## Moving to Supabase/Postgres

1. Create a Supabase project. From its dashboard, collect:
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
     (Project Settings → API)
   - The Postgres connection string (Project Settings → Database →
     Connection string → URI) for `DATABASE_URL`
2. Apply the schema: run `database/migrations/0001_init.sql` against your
   Supabase project (SQL Editor, or `psql "$DATABASE_URL" -f database/migrations/0001_init.sql`).
   This includes starter Row Level Security policies — review and extend
   them before exposing the database to anything other than this backend's
   service-role connection (see the comments at the bottom of that file).
3. In `backend/prisma/schema.prisma`, change:
   ```diff
   - provider = "sqlite"
   + provider = "postgresql"
   ```
4. Update `backend/.env`: set `DATABASE_URL` to the Supabase connection
   string, and `DB_PROVIDER=postgresql`.
5. `npx prisma generate` (regenerates the client against the new provider).
6. Re-run `npm run db:seed` and `npm run data:generate` — the generator
   writes through Prisma, so it works unchanged against Postgres; for a
   large dataset use `npm run data:generate:full` and expect it to take
   meaningfully longer than the demo-scale ~30s run.
7. **Never** put `SUPABASE_SERVICE_ROLE_KEY` in frontend code or a
   `VITE_`-prefixed env var — it must stay backend-only.

## Switching auth to Supabase Auth

The current backend issues its own JWTs (`backend/src/services/authService.ts`)
against the app's own `User` table, by design (see
[architecture.md](architecture.md) for why). To move to real Supabase
Auth:

1. Replace `authService.login`/`register` with calls to
   `@supabase/supabase-js`'s `auth.signInWithPassword` /
   `auth.signUp`.
2. Replace `requireAuth` (`backend/src/middleware/auth.ts`) with
   Supabase JWT verification (Supabase issues its own JWTs, verifiable
   with the project's JWT secret or via `supabase.auth.getUser(token)`).
3. The `User.role`/`plantId` fields become either custom claims on the
   Supabase JWT or a separate `profiles` table keyed by `auth.users.id` —
   either works with the existing `backend/src/utils/roles.ts` RBAC logic
   unchanged, since it only reads `req.user.role`.

## Building for production

```bash
npm run build          # builds backend (tsc) and frontend (vite build)
npm run build:backend  # backend/dist/
npm run build:frontend # frontend/dist/ (static assets)
```

Serve `frontend/dist/` from any static host (or behind the same reverse
proxy as the API); run `backend/dist/server.js` with `NODE_ENV=production`
and the production `.env` values. Set `FRONTEND_URL` to the deployed
frontend origin (used for CORS).

## Environment variables reference

See `.env.example` for the full list with comments. The variables that
matter for a production deploy specifically:

| Variable | Notes |
|---|---|
| `JWT_SECRET` | **Must** be changed from the dev default before any non-local deployment |
| `DATABASE_URL` | Supabase Postgres connection string in production |
| `FRONTEND_URL` | Used for CORS; must match the deployed frontend's origin |
| `NODE_ENV=production` | Disables verbose request logging, enables generic error messages |
| `AI_PROVIDER` | Leave `none` unless you've wired an LLM per [ai-engine.md](ai-engine.md) |

## What this repo does not set up

No Docker, Kubernetes, or CI/CD pipeline is included — per the brief's own
instruction not to over-engineer a project this size ("Do not add
unnecessary microservices... the goal is a well-architected monolithic
full-stack application"). A `docker/` directory exists in the project
structure for a future containerized deploy but is intentionally empty in
this pass; add a `Dockerfile` per workspace and a `docker-compose.yml`
wiring them to a Postgres container if you want one.
