# Response Submission API

`POST /api/v1/public/survey-sources/:publicSourceReference/responses` is anonymous and requires `Content-Type: application/json` plus a cryptographically random UUID v4 `Idempotency-Key` header.

The body contains only `locale`, the rendered public `surveyVersionReference` precondition, and typed answers keyed by public question/option code. Source, binding, and version database identifiers are server-derived. Success returns `status: ACCEPTED`, opaque `responseReference`, `receivedAt`, and `cooldownExpiresAt`; no internal identifiers are returned. The same key and payload deterministically replay that acknowledgement. Reusing a key for changed content returns conflict.

The dedicated HttpOnly `m_pc` public-client cookie is the browser-scoped cooldown signal, not patient identity. A new operation from the same cookie and stable QR source during `PUBLIC_SUBMISSION_COOLDOWN_SECONDS` returns `429`, safe code `PUBLIC_SUBMISSION_COOLDOWN`, and `Retry-After`. The public bootstrap includes `submissionAvailability`; public-reference rotation cannot bypass the source-keyed guard. See `PUBLIC_SUBMISSION_DUPLICATE_PREVENTION.md`.
