# Phase 3 — Identity and Authorization

## Status

Phase 3 is in progress. Phase 3A implements the authorization core approved by the Phase 0 and Phase 1 governance baseline; it does not complete Microsoft Entra integration, browser sessions, or production authentication.

## Implemented scope

- Internal users linked to immutable external identity keys.
- Canonical roles, permissions, role mappings, effective-dated assignments, typed scopes, per-assignment grants, explicit denies, and independent doctor-data eligibility.
- Central default-deny authorization evaluation and NestJS guard/decorator infrastructure.
- Step-up authentication-strength representation and auditable administration services.
- Transactional append-only audit events with an audit outbox.
- Reviewed Prisma migration, deterministic idempotent seed, unit tests, and isolated PostgreSQL integration tests.

## Boundaries

No survey, QR, response, case, report, notification, patient-data, production cloud, or external connector feature is implemented. Entra token validation and production session lifecycle remain Phase 3B work under the open production decisions.

## Evidence

- [Identity data model](IDENTITY_DATA_MODEL.md)
- [Authorization engine](AUTHORIZATION_ENGINE.md)
- [Canonical RBAC seed](CANONICAL_RBAC_SEED.md)
- [Authorization test matrix](AUTHORIZATION_TEST_MATRIX.md)
- [Migration review](MIGRATION_REVIEW.md)
- [Phase 3A review report](PHASE_3A_REVIEW_REPORT.md)
