# JIT Provisioning

## Source requirement

JIT resolution uses only `MICROSOFT_ENTRA + tenant ID + immutable object ID`. Email, display name, preferred username, and other mutable claims are neither matched nor stored. A first valid sign-in creates one `InternalUser` and one `ExternalIdentity` in a transaction and grants no role, permission, scope, explicit grant, or doctor-data eligibility.

The database uniqueness constraint on provider/tenant/subject and retry-after-conflict resolution make simultaneous first sign-ins converge on one link. User/link creation and `AUTH_JIT_USER_CREATED` / `AUTH_EXTERNAL_IDENTITY_LINKED` audit-outbox rows commit atomically; audit failure rolls back the identity creation. An existing link updates only `lastObservedAt`.

Both an inactive link and a disabled local user fail closed before session creation. The same states are rechecked on every server session authentication. A newly provisioned user is authenticated but has `NO_ASSIGNMENT`; central default deny remains authoritative and no SUPER_ADMIN seed occurs.

## Decisions

**Recommendation.** Keep mutable profile data outside this table until an approved product need, purpose, retention rule, and non-authoritative labeling exist.

**[DECISION REQUIRED].** Administrative activation, assignment, and deactivation UX belongs to a later approved task; Phase 3B1 deliberately provides none.
