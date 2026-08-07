# Public Survey Read-Only UX

`/survey/[publicSourceReference]` resolves a privacy-safe immutable Phase 4B manifest with `credentials: omit` and `cache: no-store`. Malformed, unknown, inactive, suspended, retired, rotated, and withdrawn sources share one generic unavailable state.

The responsive page supports Turkish, Arabic, and English, preserves question/option order, renders rating labels, and applies true RTL direction to Arabic. Rating, choice, and free-text controls are browser-only demonstration state. A rating of three or below visually reveals the configured comment requirement.

There is no enabled submit action or answer-submission capability. The Phase 4 demonstration may render a disabled submit button that performs no network request and persists no answers. There is no response endpoint, tracking identifier, patient-data input, or cookie creation. Development copy explicitly says answers are not saved or sent. Production patient wording, enabled submission, and response behavior remain deferred to Phase 5 and separately governed; this page must not be represented as a working collection channel.
