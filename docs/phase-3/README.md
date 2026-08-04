# Phase 3 — Identity and Authorization

## Status

Phase 3A through Phase 3C2 were explicitly approved by the project owner on 2026-08-04 at commit `76a9adeca081b3a7fa77199a5b67f259b4943a33`. Phase 3A implements authorization, Phase 3B1 Entra OIDC/server sessions, Phase 3B2 step-up/session freshness, Phase 3C1 the administration backend, and Phase 3C2 the accessible multilingual administration UX. The approved status is **PHASE 3 APPROVED — READY FOR SURVEY DOMAIN IMPLEMENTATION**. This is not production Entra/Conditional Access approval, break-glass approval, or deployment readiness.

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
- Backend-authorized, step-up/CSRF-protected user and identity lifecycle, assignment/scope/period, explicit-deny, independent doctor-eligibility, effective-access, and administrative session operations.
- Bounded privacy-minimized pagination, optimistic concurrency, transactional last-`SUPER_ADMIN` protection, additive concurrency indexes/versions, and Phase 3C1 audit/outbox evidence.
- Protected administration navigation and bounded user/detail experiences covering lifecycle, identities, assignments/scopes/periods, denies, doctor eligibility, effective access, sessions, and forced reauthentication.
- Runtime-validated client contracts, CSRF-safe writes, explicit confirmation, no-replay step-up, safe conflict recovery, self-service sessions, TR/AR/EN localization, Arabic RTL, and accessible responsive states.

## Boundaries

No survey, QR, response, case, report, notification, patient-data, production cloud, external connector, local authentication, or break-glass feature is implemented. Mutable role-permission administration, bulk administration, real Entra values, final Conditional Access/MFA policy, production session-duration governance, concurrent-session rules, final cookie-domain configuration, and approved break-glass policy remain deferred or open under DEC-017.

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
- [Administration API](ADMINISTRATION_API.md)
- [User lifecycle administration](USER_LIFECYCLE_ADMINISTRATION.md)
- [Assignment administration](ASSIGNMENT_ADMINISTRATION.md)
- [Explicit deny administration](EXPLICIT_DENY_ADMINISTRATION.md)
- [Doctor-data eligibility administration](DOCTOR_ELIGIBILITY_ADMINISTRATION.md)
- [Last SUPER_ADMIN protection](LAST_SUPER_ADMIN_PROTECTION.md)
- [Phase 3C1 test matrix](PHASE_3C1_TEST_MATRIX.md)
- [Phase 3C1 review report](PHASE_3C1_REVIEW_REPORT.md)
- [Administration UX](ADMINISTRATION_UX.md)
- [Administration navigation](ADMINISTRATION_NAVIGATION.md)
- [Administration interaction states](ADMINISTRATION_INTERACTION_STATES.md)
- [Step-up UX flow](STEP_UP_UX_FLOW.md)
- [Administration accessibility and localization](ADMINISTRATION_ACCESSIBILITY_LOCALIZATION.md)
- [Phase 3C2 test matrix](PHASE_3C2_TEST_MATRIX.md)
- [Phase 3 end-to-end traceability](PHASE_3_END_TO_END_TRACEABILITY.md)
- [Phase 3 security closure review](PHASE_3_SECURITY_CLOSURE_REVIEW.md)
- [Phase 3C2 review report](PHASE_3C2_REVIEW_REPORT.md)
- [Phase 3 final review](PHASE_3_FINAL_REVIEW.md)
- [Phase 3 project-owner approval](PHASE_3_OWNER_APPROVAL.md)
