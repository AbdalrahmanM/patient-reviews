# ADR-0001: Public submission duplicate prevention

- Status: Approved
- Date: 2026-08-16
- Owner: Project owner
- Related requirements: R-032, SEC-DATA-002, SEC-DATA-014
- Related open questions: OQ-026 / DEC-025 (partially resolved)

## Context

Anonymous patients can double-click, retry a slow request, or revisit the same QR source in a new browser session. There is no patient login. The approved task requires exact-operation idempotency and a separate rolling 24-hour same-browser/same-stable-QR-source duplicate window, without invasive fingerprinting or authoritative IP identity. Enforcement must survive replicas/restarts and close concurrent check-then-insert races.

## Options considered

- React button disabling or browser local storage: insufficient because the backend/database is not authoritative and refresh/retry bypasses it.
- IP plus survey: rejects unrelated patients on shared hospital networks and binds identity to unstable/privacy-sensitive network data.
- Survey-version keying: incorrectly blocks distinct evaluation points and lets source-reference rotation semantics drift.
- Response-only queries without a guard: possible, but they either attach the anonymous hash to operational response rows or cannot enforce a compact unique concurrency boundary cleanly.
- Separate response idempotency plus a durable minimized guard: preserves distinct semantics and creates one narrow database concurrency key.

## Decision

Keep the existing unique SHA-256 idempotency-key hash on `SurveyResponse` for exact-operation replay. Add `public_submission_guard`, uniquely keyed by SHA-256 of the dedicated opaque `m_pc` cookie and stable `QrSource.id`. Recheck lifecycle/version and update the guard in the same serializable transaction as response creation. Configure the rolling window with validated `PUBLIC_SUBMISSION_COOLDOWN_SECONDS`, default 86,400. Bootstrap returns server-authoritative availability; new operations during the window return `409 Conflict`, safe code `DUPLICATE_RESPONSE_WINDOW`, and `Retry-After`. IP and fingerprints are excluded from identity.

## Consequences

- Exact retries return the original accepted acknowledgement; new keys during the 24-hour window are blocked.
- Different QR sources remain independent even when bound to the same survey version; public-reference rotation preserves the guard.
- Raw cookie values are not stored or exposed to staff/reporting contracts.
- One additive table/migration is required; historical responses need no backfill or mutation.
- Clearing/changing the browser cookie bypasses the browser-scoped control by accepted privacy tradeoff.
- Guard lifecycle/retention beyond active duplicate-window evaluation remains governed by DEC-025; this ADR does not invent deletion periods.
- Unit, HTTP/security, localized Web, and PostgreSQL concurrency/legacy tests are required.

## Approval

- Approved by: Project owner
- Approval date: 2026-08-16
- Evidence/reference: Explicit public survey submission duplicate-prevention task supplied for branch `pilot/azure-deployment`; decision log DL-063.

The later owner instruction on 2026-08-16 supersedes DL-063's original 15-minute value with the rolling 24-hour policy recorded by DL-064. The persistence and privacy architecture is unchanged.
