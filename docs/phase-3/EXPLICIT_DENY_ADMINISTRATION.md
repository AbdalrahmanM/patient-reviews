# Explicit Deny Administration

## Source requirement

Explicit deny is a first-class, effective-dated restriction and overrides otherwise applicable administrative grants. It must not be bypassed by role, direct permission, scope, step-up, or session state.

## Implemented behavior

- Global `permission.assign` permits bounded deny listing and versioned deny create/revoke operations.
- Creation requires a canonical permission code, one valid typed scope, an effective interval, an allowlisted reason, and the current user version.
- Revocation preserves the deny and records revocation time, actor, reason, and a new deny version.
- Effective-access inspection returns applicable active denies and removes their permissions from the computed permission set.
- Creating a global deny for `permission.assign`, `role.manage`, or `user.manage` is blocked when it would eliminate the final effective `SUPER_ADMIN` administration path.
- Create/revoke, user authorization freshness, audit event, and audit outbox are atomic.

Step-up does not override a deny. Phase 3C1 adds no deny bypass or emergency exception.
