# Phase 4B Test Matrix

| Risk                                                         | Evidence                                                                       |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Machine/public reference and canonical URL validation        | `qr-source.domain.test.ts`, environment tests                                  |
| Lifecycle, binding, rotation, withdrawal, concurrency        | `qr-source.integration.test.ts`                                                |
| One current binding and immutable history                    | migration constraints plus integration tests                                   |
| Public manifest TR/AR/EN, RTL, privacy-safe fields           | repository and HTTP tests                                                      |
| Missing session/permission/step-up/CSRF/strict DTO           | `administration.http.test.ts`                                                  |
| Artifact bounds, deterministic SVG/PNG, safe headers/content | service and HTTP tests                                                         |
| Explicit deny/disabled identity/canonical RBAC               | unchanged Phase 3 authorization suites plus QR HTTP denial                     |
| Audit/outbox atomicity                                       | repository transactions, integration audit assertions, existing rollback tests |
| Draft and withdrawn distribution prevention                  | published-binding trigger, resolver joins, withdrawal tests                    |
| No public mutation/submission route                          | route inventory and HTTP negative test                                         |

Fresh-database evidence applies all migrations to PostgreSQL 18.3 before `pnpm test:integration`. The combined gate also runs format, lint, strict typecheck, unit/HTTP coverage, build, Prisma validation, and Compose validation.
