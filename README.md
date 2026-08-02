# Medar Patient Experience Platform

This repository contains the Phase 2 implementation foundation for the Medar Patient Experience Platform. It is a pnpm Modular Monolith with separate Next.js, NestJS API, and NestJS Worker runtimes. Phase 2A contains no patient, identity, authorization, survey, case, report, notification, or integration functionality.

## Prerequisites

- Node.js 24 LTS (use `.nvmrc`)
- Corepack and pnpm 11.18.0
- Docker Desktop with Docker Compose

## First local setup

```powershell
corepack enable
corepack prepare pnpm@11.18.0 --activate
pnpm install --frozen-lockfile
Copy-Item .env.example .env
Copy-Item infrastructure/local/.env.example infrastructure/local/.env
```

Replace only the local example password in both untracked environment files, keeping `DATABASE_URL` and the Compose values aligned. Then start PostgreSQL and validate the workspace:

```powershell
pnpm docker:up
pnpm check
pnpm dev
```

The default local endpoints are the localized web foundation at `http://localhost:3000/tr`, web health at `http://localhost:3000/health`, API liveness at `http://127.0.0.1:3001/api/v1/health/live`, and API readiness at `http://127.0.0.1:3001/api/v1/health/ready`. The Worker has no HTTP endpoint and registers no jobs.

Stop the local database without deleting its named volume with `pnpm docker:down`. See `docs/phase-2/LOCAL_DEVELOPMENT.md` for troubleshooting and `docs/phase-2/QUALITY_GATES.md` for all checks.

## Safety boundary

Only synthetic local values are permitted. Never commit `.env` files, credentials, production connection strings, or real patient or hospital operational data. The preserved architecture source remains `docs/source/Technical_Architecture_Implementation_Plan.docx`.
