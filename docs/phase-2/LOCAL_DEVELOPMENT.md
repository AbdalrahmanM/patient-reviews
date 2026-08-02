# Local Development

## Setup

From the repository root, enable the pinned package manager and install exactly from the lockfile:

```powershell
corepack enable
corepack prepare pnpm@11.18.0 --activate
pnpm install --frozen-lockfile
Copy-Item .env.example .env
Copy-Item infrastructure/local/.env.example infrastructure/local/.env
```

Choose a local-only password and update both untracked files. Do not reuse production, personal, or hospital credentials.

## Run

```powershell
pnpm docker:up
pnpm dev
```

Individual processes are available through `pnpm dev:web`, `pnpm dev:api`, and `pnpm dev:worker`. Shared packages and the Prisma client are built before development processes start.

## Database operations

`pnpm docker:config` validates Compose from the committed example without starting resources. `pnpm docker:up` starts only the repository-scoped PostgreSQL service. `pnpm docker:logs` follows its logs. `pnpm docker:down` stops and removes this Compose project's container and network while retaining the named volume.

Prisma validation and generation do not connect to PostgreSQL. Phase 2A intentionally has no migration because it has no models. A future schema change must include a checked-in migration and database integration tests.

## Troubleshooting

- Port 5432 collision: choose another `POSTGRES_PORT` and use the same port in `DATABASE_URL`.
- API readiness returns 503: confirm the container is healthy and the local URL matches Compose credentials.
- Invalid environment startup: use the Zod issue output locally to correct the value; external API responses never expose configuration details.
- Stale generated code: run `pnpm db:generate` and `pnpm build:packages`.
