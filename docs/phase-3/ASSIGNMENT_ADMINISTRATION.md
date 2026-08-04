# Assignment Administration

## Source requirement

User assignments are effective-dated, role-bound, scoped grants. Scope evaluation must remain attached to the same assignment, canonical RBAC must remain governed, and security reductions must update authorization freshness immediately.

## Implemented behavior

- A global `permission.assign` administrator may list, create, revoke, replace scopes, or change an assignment period.
- Creation accepts one canonical role, one or more structurally valid scopes, an effective interval, and an allowlisted reason. Optional direct permissions must be canonical and remain subject to role eligibility restrictions.
- `GLOBAL` cannot be combined with another scope or carry a reference. Every non-global scope requires an opaque reference.
- Role-code, permission-code, scope-type, interval, duplicate-assignment, and mass-assignment tampering are rejected.
- Scope and period replacement update the assignment version and the owning user's authorization/user versions in one serializable transaction.
- Revocation is append-preserving: the assignment remains historical with status/reason/revocation metadata and cannot silently regain effect.
- Canonical roles, permissions, and role-permission mappings are read-only in Phase 3C1.

## Concurrency and safety

Create commands compare `expectedUserVersion`; assignment changes compare the assignment `expectedVersion`. PostgreSQL serializable write conflicts are retried at most three times, after which the operation fails closed. The final effective global `SUPER_ADMIN` path cannot be revoked, de-scoped, expired, or indirectly removed.
