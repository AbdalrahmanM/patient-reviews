# Response Submission API

`POST /api/v1/public/survey-sources/:publicSourceReference/responses` is anonymous and requires `Content-Type: application/json` plus a cryptographically random UUID v4 `Idempotency-Key` header.

The body contains only `locale`, the rendered public `surveyVersionReference` precondition, and typed answers keyed by public question/option code. Source, binding, and version database identifiers are server-derived. Success returns `status: ACCEPTED`, opaque `responseReference`, and `receivedAt`; no internal identifiers are returned. Unknown fields, cookies as authority, and update/delete routes are unsupported.
