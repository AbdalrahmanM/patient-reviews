# Phase 3 — Identity and Authorization

## Status

Phase 3 is in progress. Phase 3A implements the authorization core, Phase 3B1 implements staff Entra OIDC/server sessions, and Phase 3B2 is accepted for its approved step-up/session-freshness scope after completing the clean Linux gate. This is not production Entra, Conditional Access, or deployment readiness.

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
- Server-started, purpose-allowlisted and session/user/identity-bound step-up with strict synthetic provider evidence and account-switch rejection.
- Time-bounded `STEP_UP_VERIFIED`, token/CSRF rotation, fixed absolute expiry, safe downgrade, authorization/security-stamp freshness, forced reauthentication, and ownership-safe session controls.

## Boundaries

No survey, QR, response, case, report, notification, patient-data, production cloud, external connector, local authentication, or break-glass feature is implemented. Admin user-management UI, Admin role-management UI, full interactive session-management UX, mutable role-permission administration, real Entra values, final Conditional Access/MFA policy, production session-duration governance, concurrent-session rules, final cookie-domain configuration, and approved break-glass policy remain deferred or open under DEC-017.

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
- [Step-up authentication](STEP_UP_AUTHENTICATION.md)
- [Authorization freshness](AUTHORIZATION_FRESHNESS.md)
- [Session revocation](SESSION_REVOCATION.md)
- [Self-service session management](SELF_SERVICE_SESSION_MANAGEMENT.md)
- [Step-up API](STEP_UP_API.md)
- [Phase 3B2 test matrix](PHASE_3B2_TEST_MATRIX.md)
- [Phase 3B2 migration review](MIGRATION_3B2_REVIEW.md)
- [Phase 3B2 review report](PHASE_3B2_REVIEW_REPORT.md)
