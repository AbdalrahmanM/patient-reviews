# Session Security Model

## Source requirement

The browser receives one opaque random session token in an HttpOnly cookie. Only its SHA-256 hash is persisted. The cookie contains no identity, role, permission, scope, claim, or provider token. Authorization is recalculated by the Phase 3A server policy boundary.

## Lifecycle

`AuthSession` links an internal user and external identity, records server-derived `STANDARD` or `MFA` strength, locale, idle and immutable absolute expiry, last-seen, rotation, revocation, version, and safe creation IDs. Active lookup is by unique token hash. The middleware ignores arbitrary identity/role headers, loads both user and external-link status, and attaches only a verified internal principal.

Expired, revoked, rotated, disabled-user, and inactive-external-link sessions deny access. Expiry/disablement revokes the session with transactional audit/outbox evidence. Idle writes are bounded to at most once per minute. Rotation uses optimistic versioning, replaces the token and CSRF hash, and immediately invalidates the prior token. Absolute expiry is never extended.

The cookie has `HttpOnly`, `Path=/`, configured `SameSite`, configured `Secure`, no domain, and an absolute expiry. Invalid-session handling and logout explicitly clear it. Development may use `Secure=false`; production validation requires HTTPS and `Secure=true`.

No IP address or user-agent is stored because an approved privacy-minimized use has not been established. Cleanup deletes at most 500 terminal/expired sessions in one repository call; no production schedule is created.

## Decisions

**Recommendation.** Operate the cleanup repository capability through the Worker only after an owner-approved schedule and observability policy exist.

**[DECISION REQUIRED].** DEC-017 retains production idle/absolute/rotation values, concurrent-session limits, final SameSite and cookie-domain settings, Conditional Access, and complete step-up behavior. `STEP_UP_VERIFIED` remains unavailable in Phase 3B1.
