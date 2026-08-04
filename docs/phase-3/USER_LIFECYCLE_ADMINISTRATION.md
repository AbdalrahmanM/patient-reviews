# User Lifecycle Administration

## Source requirement

Administrators with global `user.manage` may inspect privacy-minimized internal-user records and enable or disable them. Identity, permission, scope, and authentication strength remain server-derived. Disablement must take effect immediately and all changes must be audited.

## Implemented behavior

- User lists and details return only opaque reference, status, version, timestamps, active-identity count, effective role codes, and whether an active assignment exists.
- Enable/disable commands require an allowlisted reason, optimistic version, `STEP_UP_VERIFIED`, CSRF, global scope, and `user.manage`.
- Disablement increments the user version, authorization version, and security stamp; sets `sessionsValidAfter`; revokes active sessions; and writes the success/freshness/security-stamp audit evidence atomically.
- Enabling restores only the user lifecycle state. It does not reactivate an identity, restore a revoked assignment, recreate a session, or grant access.
- A command that would remove the final effective `SUPER_ADMIN` path is rejected transactionally.

## Privacy and failure behavior

There is no search by email, name, subject claim, tenant claim, or phone number. Unknown properties and unsafe filters fail validation. Stale versions and invalid state transitions return safe conflicts without leaking persistence details. The API never accepts a client-provided actor or audit outcome.
