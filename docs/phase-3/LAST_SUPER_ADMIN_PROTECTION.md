# Last SUPER_ADMIN Protection

## Invariant

At least one effective administration path must remain: an active internal user with an active external identity, an effective active `SUPER_ADMIN` assignment carrying a `GLOBAL` scope, and no effective global explicit deny for `permission.assign`, `role.manage`, or `user.manage`.

## Protected operations

The invariant is evaluated inside the same PostgreSQL serializable transaction as user disablement, identity deactivation, assignment revocation, assignment scope replacement, assignment-period reduction, and critical global-deny creation. A transaction advisory lock serializes competing administration mutations; optimistic versions prevent lost updates; bounded serialization retries handle PostgreSQL write-conflict races.

When an operation would remove the final path, no business state or freshness value changes. The transaction records `AUTH_ADMIN_LAST_SUPER_ADMIN_PROTECTION_TRIGGERED` with a denied outcome and safe allowlisted metadata, then returns a privacy-safe conflict. This control is not break-glass authentication and does not create an alternate credential.

## Verification

PostgreSQL integration tests establish competing paths, make all but one temporarily ineffective, assert that final-path removal is rejected and audited, and restore the temporary test restrictions. A concurrent mutation test proves only one command can consume a user version.
