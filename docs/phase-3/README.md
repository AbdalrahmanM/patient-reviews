# Phase 3 — Identity and Authorization

## Status

Phase 3 is in progress. Phase 3A implements the authorization core and Phase 3B1 implements the staff Entra OIDC and server-session core approved by the Phase 0 and Phase 1 governance baseline. Phase 3B1 is not production Entra readiness and does not complete step-up authentication.

## Implemented scope

- Internal users linked to immutable external identity keys.
- Canonical roles, permissions, role mappings, effective-dated assignments, typed scopes, per-assignment grants, explicit denies, and independent doctor-data eligibility.
- Central default-deny authorization evaluation and NestJS guard/decorator infrastructure.
- Step-up authentication-strength representation and auditable administration services.
- Transactional append-only audit events with an audit outbox.
- Reviewed Prisma migration, deterministic idempotent seed, unit tests, and isolated PostgreSQL integration tests.
- Typed single-tenant Entra OIDC configuration, Authorization Code Flow with PKCE S256, strict synthetic OIDC/JWKS validation, and single-use transactions.
- Immutable-identity JIT provisioning without grants, opaque hashed server sessions, rotation/revocation, synchronizer CSRF, and transactional authentication audit/outbox evidence.
- Minimal accessible TR/AR/EN staff authentication states with Arabic RTL and authenticated-but-no-assignment handling.

## Boundaries

No survey, QR, response, case, report, notification, patient-data, production cloud, external connector, Admin user-management, local authentication, or complete step-up feature is implemented. Real Entra values, Conditional Access/MFA policy, production session values, concurrent-session rules, and final browser settings remain open under DEC-017.

## Evidence

- [Identity data model](IDENTITY_DATA_MODEL.md)
- [Authorization engine](AUTHORIZATION_ENGINE.md)
- [Canonical RBAC seed](CANONICAL_RBAC_SEED.md)
- [Authorization test matrix](AUTHORIZATION_TEST_MATRIX.md)
- [Migration review](MIGRATION_REVIEW.md)
- [Phase 3A review report](PHASE_3A_REVIEW_REPORT.md)
- [Entra OIDC foundation](ENTRA_OIDC_FOUNDATION.md)
- [Session security model](SESSION_SECURITY_MODEL.md)
- [JIT provisioning](JIT_PROVISIONING.md)
- [CSRF protection](CSRF_PROTECTION.md)
- [Authentication API](AUTHENTICATION_API.md)
- [Authentication test matrix](AUTHENTICATION_TEST_MATRIX.md)
- [Phase 3B1 migration review](MIGRATION_3B1_REVIEW.md)
- [Phase 3B1 review report](PHASE_3B1_REVIEW_REPORT.md)
