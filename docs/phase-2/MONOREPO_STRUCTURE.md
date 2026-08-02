# Monorepo Structure

```text
apps/
  web/       Next.js browser-facing foundation
  api/       NestJS HTTP API composition root
  worker/    NestJS application context; no HTTP listener
packages/
  config/        strict tsconfig bases and environment schemas
  database/      private Prisma lifecycle and DatabasePort
  localization/  tr/ar/en validation, direction, and foundation messages
  security/      request ID, redaction, and safe-error primitives
  types/         non-domain cross-application contracts
  ui/            accessible non-business React primitives
prisma/          schema and Prisma 7 configuration
infrastructure/local/  PostgreSQL-only Compose foundation
```

## Dependency direction

Applications compose packages; packages never import applications. The web application may use `config`, `localization`, `types`, and `ui`, but must never use `database` or server-only configuration. API and Worker may use the database boundary. No application imports another application.

The database package hides the Prisma client behind `DatabasePort`. There are no Prisma domain models or migrations in Phase 2A. Future business modules must own domain behavior and deliberate interfaces; transport controllers and React components are not business-logic owners.

All workspace packages are private `@medar/*` packages and have no public publish configuration.
