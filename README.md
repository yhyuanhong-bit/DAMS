# DAMS — Data Asset Management System

Internal inventory and governance console for servers, data centers, organizational hierarchy, and data-quality workflows (alias mapping, dictionary governance, Excel import pipelines).

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | React 19 + TypeScript, Vite 6, TanStack Router + Query, Zustand, Tailwind 4, Radix UI |
| i18n | i18next (en / zh-TW / zh-CN) |
| API server | Hono 4 on `@hono/node-server` |
| Validation | `@hono/zod-validator` + zod |
| ORM | Prisma 7 with `@prisma/adapter-pg` |
| Database | PostgreSQL 16 |
| Auth | JWT (`jsonwebtoken`) + bcrypt (`bcryptjs`) |

## Quick start

**Prerequisites:** Node 20+, Docker (for Postgres), `openssl` on PATH.

```bash
# 1. Clone and install deps
cd /path/to/DAMS
npm install

# 2. Create local env file
cp .env.example .env

#    Then edit .env — at minimum:
#    - JWT_SECRET: generate with `openssl rand -base64 48`
#    - POSTGRES_PASSWORD: anything, will be used by docker-compose
#    - DATABASE_URL: keep the host/port consistent with POSTGRES_PORT

# 3. Start Postgres
docker compose up -d

# 4. Apply migrations + seed
npx prisma migrate deploy
npx tsx prisma/seed.ts     # prints a random default password for all seed users

# 5. Run API + frontend (two processes, one terminal)
npm run dev:all
#   API  → http://localhost:3333
#   Web  → http://localhost:3000 (proxies /api → :3333)
```

Log in with any seed username (`admin`, `subadmin`, `auditor`, `operator`, `guest`) and the password printed by step 4. Change it immediately.

## NPM scripts

| Script | What it does |
|--------|--------------|
| `npm run dev` | Frontend only (Vite dev server on :3000) |
| `npm run dev:server` | API only (tsx watch on :3333) |
| `npm run dev:all` | Both in parallel (via `concurrently`) |
| `npm run build` | Type-check then `vite build` → `dist/` |
| `npm run lint` | ESLint |
| `npm run check:i18n` | Verify locale file alignment and scan for hardcoded strings |

## Project structure

```
src/
├── features/           # feature-based UI modules (inventory, import, dictionary, ...)
├── components/         # shared layout + UI components
├── routes/             # TanStack Router file-based routes (generate → routeTree.gen.ts)
├── stores/             # Zustand stores (ui, auth, notifications)
├── lib/                # frontend utilities (api client, permissions re-export, utils)
├── shared/             # code shared between frontend and server (permissions, types)
├── i18n/               # i18next setup + locales/{en,zh-TW,zh-CN}/*.json
├── mocks/              # MSW handlers (not wired in; VITE_ENABLE_MSW=false)
├── types/              # frontend type definitions
└── server/             # Hono API
    ├── index.ts          # createApp(): CORS + secureHeaders + bodyLimit + routes
    ├── standalone.ts     # node-server entrypoint used by dev:server
    ├── auth.ts           # JWT sign/verify, bcrypt helpers
    ├── middleware.ts     # authMiddleware + getUser(c)
    ├── db.ts             # Prisma client
    ├── schemas.ts        # zod validators for all POST/PUT routes
    ├── routes/           # route modules (one file per resource)
    └── lib/              # rbac, scope filters, errors, normalization
prisma/
├── schema.prisma
├── migrations/
└── seed.ts             # dev-only; refuses to run in NODE_ENV=production
scripts/
└── check-i18n.mjs      # CI-friendly i18n completeness checker
docs/audit/
└── FIX-PLAN.md         # prioritized remediation plan from the 2026-04 audit
```

## Environment variables

See `.env.example` for the full list. Required:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres connection string |
| `JWT_SECRET` | ≥32-char secret, required; server refuses to boot without it |
| `ALLOWED_ORIGINS` | Comma-separated CORS allowlist |
| `POSTGRES_PASSWORD` | Used by docker-compose (required there too) |

Optional: `VITE_API_BASE_URL`, `VITE_ENABLE_MSW`, `SEED_DEFAULT_PASSWORD`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PORT`, `API_PORT`.

## Auth & RBAC

Five roles defined in `src/shared/permissions.ts` (single source of truth, imported by both frontend and server):

| Role | Data scope | Key permissions |
|------|------------|-----------------|
| `central_admin` | global | everything |
| `subgroup_admin` | subgroup | edit servers/DCs/import within their subgroup |
| `audit_compliance` | global read-only | approve aliases, view audit log |
| `inventory_operator` | own_bu | edit/import servers within their BU |
| `guest_viewer` | restricted | read-only view |

Auth flow:
1. `POST /api/auth/login` → returns JWT (24h)
2. Frontend stores in `localStorage` under `dams_auth_token`
3. `Authorization: Bearer <token>` on every API request
4. `authMiddleware` verifies token and injects `{userId, role, orgCode}` into request context
5. `requirePermission('canEditServers')` / `requireRole('central_admin')` middleware guard sensitive endpoints

## Known remediation tasks

See [`docs/audit/FIX-PLAN.md`](docs/audit/FIX-PLAN.md) for the full prioritized list. Highlights not yet addressed:
- **H6** pg_trgm GIN indexes for search fields (needs DB migration)
- **H7** JWT revocation table + shorter TTL + refresh token (needs schema change)
- **H10** React Query key factory to unify cache invalidation
- **M5** Unified soft-delete semantics across models
- **L4** Test framework (vitest + MSW wiring)
- **L6** Husky + lint-staged pre-commit pipeline
