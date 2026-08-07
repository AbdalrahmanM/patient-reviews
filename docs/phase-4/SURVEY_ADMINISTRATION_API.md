# Survey Administration API

All endpoints are under `/api/v1/admin`, require a verified staff session, global scope, backend permission evaluation, safe errors, and bounded strict DTO validation. Unsafe methods also require synchronizer CSRF. Publication additionally requires `STEP_UP_VERIFIED` as the explicit Phase 4A task control.

Read operations cover template listing/detail, version history/detail, preview, and readiness validation. Mutations cover template/initial-draft creation, draft-from-published creation, question add/update/remove/reorder, localized survey content, conditional policy, and publication.

Permissions are the approved canonical codes: `survey.read`, `survey.create`, `survey.edit_draft`, `survey.translation.manage`, and `survey.publish`. References are opaque UUIDs. Cursor pagination is capped at 50. No patient data, content bodies, internal identifiers, tokens, or sensitive metadata are emitted to audit/outbox records.

The canonical Phase 3 RBAC table did not designate publication as a step-up operation. The direct Phase 4A implementation brief required it, so the endpoint applies the stronger control without changing canonical role-permission mappings. Owner reconciliation can later remove or formally adopt that extra authentication-strength gate.
