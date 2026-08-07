# Phase 4A Test Matrix

| Risk                                                                      | Evidence                                   |
| ------------------------------------------------------------------------- | ------------------------------------------ |
| Rating, localization, ordering, hybrid-flow and policy rules              | `survey.domain.test.ts`                    |
| Missing session/permission, CSRF, step-up, strict DTOs, opaque references | `administration.http.test.ts` survey cases |
| Fresh migration chain                                                     | PostgreSQL 18.3 `prisma migrate deploy`    |
| Singleton draft/published and uniqueness                                  | `survey.integration.test.ts`               |
| Draft save and stale optimistic write                                     | `survey.integration.test.ts`               |
| Publication, prior withdrawal, audit/outbox atomicity                     | `survey.integration.test.ts`               |
| Published-content database immutability                                   | `survey.integration.test.ts`               |
| Concurrent draft creation                                                 | `survey.integration.test.ts`               |
| Audit failure rolls back business write                                   | `survey.integration.test.ts`               |

Required handoff commands are `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test:coverage`, `pnpm test:integration`, `pnpm build`, `pnpm db:validate`, `pnpm docker:config`, and `pnpm check`. Exact final results are recorded in the review report.
