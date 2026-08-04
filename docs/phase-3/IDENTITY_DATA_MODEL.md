# Phase 3A Identity Data Model

## Authority and classification

**Source requirement:** production staff authentication is delegated to Microsoft Entra ID; application authorization is based on the internal user and backend policy, not email or a client-supplied identity header.

**Implemented mapping:** `InternalUser` owns application lifecycle state. `ExternalIdentity` links it to the immutable tuple `(provider, tenantId, externalSubjectId)`, currently constrained to `MICROSOFT_ENTRA`. Email, display name, access tokens, refresh tokens, and session identifiers are not identity keys and are not stored by this model.

## Persistence model

- `InternalUser`: opaque UUID, `ACTIVE`/`DISABLED`, disable reason/time, optimistic version.
- `ExternalIdentity`: opaque UUID, internal-user foreign key, provider, Entra tenant/object identifiers, lifecycle timestamps, unique immutable provider/tenant/subject tuple.
- `Role`, `Permission`, `RolePermission`: governed catalogs and canonical many-to-many baseline.
- `UserAssignment`: effective-dated, revocable role assignment with actor and reason provenance.
- `AssignmentScope`: typed scope rows attached to one assignment.
- `AssignmentPermission`: explicit per-assignment grants used only for governed exceptions such as eligible `phone.decrypt` access.
- `ExplicitDeny`: effective-dated, scope-aware denial that overrides every grant.
- `DoctorDataEligibility`: independent, effective-dated eligibility gate.
- `AuditEvent`, `AuditOutboxEvent`: append-only security record and transactional delivery intent.

## Scope-reference implementation

The approved ERD does not yet contain organization, department, unit, floor, location, QR-source, or business-object tables. Phase 3A therefore stores a constrained `ScopeType` enum plus an opaque UUID reference. `GLOBAL` alone requires a null reference; every other scope type requires a UUID. Floor/location assignment scopes require an organization, department, or unit anchor in application validation.

**Recommendation:** replace applicable opaque references with typed foreign keys when each owning domain table is approved and introduced. This is schema hardening, not permission broadening. No free-form organization label or invented organization record is used.

## Invariants

Database checks enforce status/timestamp consistency, valid effective intervals, positive versions, valid scope reference shape, and audit/outbox state shape. Foreign keys use restrictive deletion. Identity provisioning, authorization mutations, audit insertion, and audit-outbox insertion share transactions so a required audit failure rolls back the business mutation.

No real staff identity is seeded. The canonical seed creates catalogs and mappings only.
