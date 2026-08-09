# Phase 5B Test Matrix

| Concern                              | Evidence                                                    |
| ------------------------------------ | ----------------------------------------------------------- |
| Threshold/priority/multiple triggers | Case-domain unit tests and response transaction integration |
| Lifecycle/evidence/stale version     | Domain and repository/API tests                             |
| One case per response/replay         | Unique response FK plus integration tests                   |
| Scope/doctor restrictions            | Authorization and Case API negative tests                   |
| Istanbul boundary/00:05              | Deterministic domain tests                                  |
| Batch/membership idempotency         | Unique database keys and Worker tests                       |
| Privacy                              | Safe-contract and prohibited-field review/tests             |

## Final verification

- Authoritative LF-safe Linux `pnpm check`: PASS.
- Unit tests: 240/240 across 37 files.
- PostgreSQL integration tests: 37/37 across 7 files, including advisory-lock concurrency and deduplication regression coverage.
- Dedicated Case HTTP/RBAC/security tests: 17/17.
- Coverage: statements 50.53%, branches 40.67%, functions 44.47%, lines 52.29%.
- Database: all 8 migrations applied; Prisma validation and generation passed.
- Production build: PASS; 59 static pages generated.
- Modern Docker Compose validation, full and production dependency audits, and peer checks: PASS.
