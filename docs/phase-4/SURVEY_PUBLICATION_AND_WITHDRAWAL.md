# Survey Publication and Withdrawal

Phase 4A publication remains unchanged: readiness produces one immutable `PUBLISHED` version and withdraws the previous active version prospectively. Phase 4B adds `POST /api/v1/admin/survey-versions/:versionReference/withdraw` as the governed sensitive boundary.

Withdrawal requires `survey.publish`, global backend scope, `STEP_UP_VERIFIED`, synchronizer CSRF, and an optimistic version. It changes only lifecycle metadata, preserves content and internal history, writes a `WITHDRAWN` publication record, and appends `SURVEY_VERSION_WITHDRAWN` plus `QR_BINDINGS_UNAVAILABLE_AFTER_WITHDRAWAL` audit/outbox evidence atomically.

Bindings are retained and sources are not silently changed or rebound. Public resolution immediately treats a binding to a withdrawn version as unavailable. Existing Phase 4A immutability triggers continue to reject content changes.
