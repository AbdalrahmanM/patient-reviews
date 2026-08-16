# Public Submission Duplicate Prevention

## Approved source requirement

The project-owner task of 2026-08-16 approves two separate public-submission controls. A UUID v4 `Idempotency-Key` identifies one exact operation; replaying the same key and payload returns the original accepted acknowledgement and never creates another response. Separately, the same anonymous browser and stable QR source are blocked for a rolling 86,400 seconds after an accepted response. A different QR source is immediately allowed, and the same source is allowed after the configured window. QR public-reference rotation does not change the stable source identity.

## Implementation

The API issues `m_pc`, a server-generated 256-bit base64url value with no PII or encoded identity. It is `HttpOnly`, `SameSite=Lax` under the current same-origin architecture, `Secure` whenever the validated API cookie configuration is secure (mandatory in production), scoped to `/api/v1/public/survey-sources`, and has a 30-day `Max-Age`. It is distinct from staff session (`m_s`), reserved CSRF (`m_c`), and step-up state. The raw value is never persisted. PostgreSQL stores only its lowercase SHA-256 representation; the high-entropy input makes offline guessing impractical without introducing a new cross-domain secret.

`public_submission_guard` is an additive prospective table with one row per anonymous-client hash and stable `QrSource.id`. It stores the last accepted response reference internally, accepted time, and cooldown expiry. The submission transaction checks idempotency first, re-resolves and locks the current active source, validates its published binding/version, checks the guard, creates the immutable response, and updates the guard atomically. Serializable conflicts retry within the repository. This remains authoritative across refreshes, process restarts, and multiple API replicas.

Public bootstrap returns `submissionAvailability` as `AVAILABLE` or `COOLDOWN` with `cooldownExpiresAt` and `retryAfterSeconds`. The browser performs a credentialed bootstrap before exposing the form. During the window it renders localized TR/AR/EN already-received copy without rendering the form. A new operation during the window returns `409 Conflict`, safe code `DUPLICATE_RESPONSE_WINDOW`, and `Retry-After`. An exact idempotent replay remains `ACCEPTED` with the original response reference/time and is not converted into a duplicate failure.

IP address is not an identity input and is not persisted by this feature. Staff evaluation/list/report contracts do not expose the client hash or guard.

## Accepted privacy limitation

Clearing cookies, using private/incognito mode, changing browsers, or using another device creates a new anonymous identity and can bypass this browser-scoped cooldown. This is accepted; the implementation deliberately adds no device/browser fingerprint and does not make IP authoritative.

## Recommendation and remaining governance

The 30-day anonymous-cookie lifetime is a privacy-balanced Pilot implementation recommendation satisfying normal refresh/revisit behavior. Final production abuse-signal retention and cookie-lifetime governance beyond this approved rolling 24-hour window remain part of DEC-025; no guard-deletion or retention period is invented here.
