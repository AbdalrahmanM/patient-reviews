# CSRF Protection

## Source requirement and design

Phase 3B1 uses a synchronizer token bound to the authenticated server session. `GET /api/v1/auth/csrf` generates a cryptographically random token, replaces the stored SHA-256 hash, and returns the plaintext token once in the response body. The token is not placed in the session cookie. Unsafe cookie-authenticated requests must send it in `X-CSRF-Token`; comparison against the stored hash is timing-safe.

The global guard applies to POST, PUT, PATCH, and DELETE. Missing/invalid tokens return a generic 403 and create `AUTH_CSRF_REJECTED` audit/outbox evidence without the token or hash. Safe methods do not mutate application state. Rotation invalidates the previous CSRF hash. OIDC state/nonce validation is separate and SameSite is defense in depth, not the CSRF control.

`AUTH_CSRF_COOKIE_NAME` is validated and reserved for a possible approved cookie-based variant; Phase 3B1 does not issue a browser-readable CSRF cookie.

## Decision status

**Recommendation.** Clients should request a fresh token immediately before an unsafe operation and retry only after re-authentication or a fresh CSRF bootstrap.

**[DECISION REQUIRED].** Any future public unauthenticated unsafe route needs an explicit, reviewed guard exemption and its own abuse controls; none is added here.
