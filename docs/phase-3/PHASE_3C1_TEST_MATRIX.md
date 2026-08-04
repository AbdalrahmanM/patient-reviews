# Phase 3C1 Test Matrix

## Automated evidence

| Concern                                                                                     | Evidence                                                              |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| DTO validation and canonical tamper rejection                                               | `administration.service.test.ts`, `administration.http.test.ts`       |
| Missing session/permission/step-up/CSRF                                                     | `administration.http.test.ts` plus existing authorization/CSRF suites |
| Privacy-minimized lists, dedicated public-reference separation, and unsafe-filter rejection | administration HTTP and PostgreSQL integration tests                  |
| User/identity lifecycle and immediate session invalidation                                  | administration HTTP and PostgreSQL integration tests                  |
| Assignment create/revoke/scope/period policy                                                | service/HTTP tests; repository atomicity/stale-write tests            |
| Explicit deny override and lifecycle                                                        | service/HTTP tests; effective-access PostgreSQL test                  |
| Independent doctor eligibility and ineligible-role denial                                   | service/HTTP tests; PostgreSQL grant/revoke test                      |
| Catalog read-only contract                                                                  | administration HTTP test and repository canonical seed                |
| Effective-access audited response                                                           | service/HTTP tests and PostgreSQL repository test                     |
| Session list/revoke-all/force reauthentication                                              | service/HTTP tests plus existing Phase 3B2 session integration tests  |
| Last `SUPER_ADMIN` invariant                                                                | PostgreSQL integration test and service conflict mapping              |
| Optimistic concurrency and serializable retry                                               | stale-write and concurrent PostgreSQL integration tests               |
| Audit/outbox atomicity                                                                      | audit-event assertions and forced audit-persistence rollback test     |
| Migration/indexes/check constraints                                                         | migration application test and Prisma validation                      |
| Default deny, scope mismatch, explicit deny, disabled user, inactive identity               | existing Phase 3A/3B authorization and authentication suites          |
| No client-trusted identity/role/strength                                                    | existing guard/session tests plus administration unknown-field tests  |

## Required gates

Acceptance requires frozen install, Prisma generation/validation, format, lint, strict typecheck, unit/HTTP tests, coverage, all PostgreSQL migrations and integration tests, focused Phase 3C1 tests, build, dependency audits, peer check, combined `pnpm check`, Compose validation, Git diff checks, and a clean Node 24 Linux run against fresh PostgreSQL 18.3. Final measured counts and coverage are recorded in `PHASE_3C1_REVIEW_REPORT.md` only after those gates pass.

## Manual review checks

Review endpoint permission/strength metadata, global CSRF coverage, transaction boundaries, last-admin counting semantics, freshness/session invalidation, pagination indexes, migration SQL, safe response fields, audit metadata allowlisting, client bundle boundaries, tracked/ignored files, and secret/data scans.
