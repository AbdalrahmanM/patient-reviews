# Phase 3C1 Administration API

## Boundary

The NestJS API exposes the Phase 3C1 backend under `/api/v1/admin`. It is a server-authoritative administration boundary; no Admin UX is included. Every route requires a verified internal session and global authorization scope. Reads require the governed `user.manage` or `permission.assign` permission shown below. Mutations additionally require `STEP_UP_VERIFIED` and synchronizer-CSRF validation.

| Resource            | Read operations                 | Mutation operations                            | Permission          |
| ------------------- | ------------------------------- | ---------------------------------------------- | ------------------- |
| Users               | list, detail                    | enable, disable                                | `user.manage`       |
| External identities | list                            | deactivate, reactivate                         | `user.manage`       |
| Assignments         | list                            | create, revoke, replace scopes, change period  | `permission.assign` |
| Explicit denies     | list                            | create, revoke                                 | `permission.assign` |
| Doctor eligibility  | list                            | grant, revoke                                  | `permission.assign` |
| Catalog             | canonical roles and permissions | none; mappings are read-only                   | `user.manage`       |
| Effective access    | calculated access               | none                                           | `user.manage`       |
| Sessions            | bounded list                    | revoke one, revoke all, force reauthentication | `user.manage`       |

## Contract rules

- References are dedicated unique UUIDv4 administration values, distinct from database primary/relationship keys. Identity claims, token material, security stamps, IP addresses, user-agent strings, and cookies are never returned.
- Lists use keyset cursors, accept only allowlisted filters/sort, default to 25 items, and reject limits above 50 or unknown properties.
- Mutation bodies are DTO allowlists. The server derives actor, target, audit outcome, authentication strength, request ID, and correlation ID.
- Versioned mutations require `expectedVersion` or `expectedUserVersion`. Stale writes return a safe HTTP 409 and write `AUTH_ADMIN_CONFLICT_REJECTED` transactionally.
- Reasons are selected from the server allowlist returned by the catalog; arbitrary free text is rejected.
- Authorization and validation failures use the shared safe error envelope and disclose no record existence beyond the governed route contract.
- `POST` and `PATCH` are covered by the global CSRF guard. CORS explicitly permits `PATCH` for the same approved origins as the existing API.

## Transaction and audit behavior

Assignment, deny, eligibility, user, and identity mutations use serializable Prisma transactions, a PostgreSQL transaction advisory lock, and a bounded retry for PostgreSQL serialization conflicts. The business mutation, authorization-freshness change, audit event, and audit outbox row commit or roll back together. Session administration uses the existing transactional session repository boundaries.

The approved Phase 3C1 actions are `AUTH_ADMIN_USER_VIEWED`, `AUTH_ADMIN_USER_DISABLED`, `AUTH_ADMIN_USER_ENABLED`, `AUTH_ADMIN_IDENTITY_DEACTIVATED`, `AUTH_ADMIN_IDENTITY_REACTIVATED`, `AUTH_ADMIN_ASSIGNMENT_CREATED`, `AUTH_ADMIN_ASSIGNMENT_REVOKED`, `AUTH_ADMIN_ASSIGNMENT_SCOPE_CHANGED`, `AUTH_ADMIN_ASSIGNMENT_PERIOD_CHANGED`, `AUTH_ADMIN_DENY_CREATED`, `AUTH_ADMIN_DENY_REVOKED`, `AUTH_ADMIN_DOCTOR_ELIGIBILITY_GRANTED`, `AUTH_ADMIN_DOCTOR_ELIGIBILITY_REVOKED`, `AUTH_ADMIN_EFFECTIVE_ACCESS_VIEWED`, `AUTH_ADMIN_SESSION_LIST_ACCESSED`, `AUTH_ADMIN_SESSION_REVOKED`, `AUTH_ADMIN_ALL_SESSIONS_REVOKED`, `AUTH_ADMIN_FORCE_REAUTHENTICATION`, `AUTH_ADMIN_LAST_SUPER_ADMIN_PROTECTION_TRIGGERED`, and `AUTH_ADMIN_CONFLICT_REJECTED`.

## Scope boundary

Canonical role/permission definitions and mappings are deliberately read-only. Phase 3C1 does not add role creation, permission creation, mutable role mappings, bulk import, a browser Admin UX, production Entra/Conditional Access configuration, or break-glass authentication.
