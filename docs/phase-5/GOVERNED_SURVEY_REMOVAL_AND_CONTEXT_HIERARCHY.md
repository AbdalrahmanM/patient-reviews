# Governed Survey Removal and Context Hierarchy

## Classification

- **Source requirements:** published versions and historical responses remain immutable; protected operations require backend authorization and audit evidence; QR payloads remain opaque.
- **Approved owner decision for this task:** “permanent removal” is a governed logical removal of an archived survey. It is not physical deletion of response, case, or audit records.
- **Recommendation implemented:** organization contexts form an administration-managed hierarchy and QR bindings reference a stable context identifier.

## Removal semantics

Only an `ARCHIVED` survey can be removed. A successful transaction sets `SurveyTemplate.removedAt`, ends every active binding to any version of that survey, retires every related non-retired QR source with `SURVEY_UNAVAILABLE`, and appends audit/outbox evidence. The normal survey and evaluation repositories exclude removed surveys. The operation never deletes survey versions, responses, answers, follow-up cases, case activity, QR history, or audit records.

Removal uses optimistic concurrency and the existing `survey.publish` permission plus verified step-up. Attempts against a non-archived, missing, already removed, or stale survey fail without partial state changes.

Historical responses are exposed through separate read-only endpoints guarded by `historical_response.read`. The canonical role catalog grants this permission only to `SUPER_ADMIN` and `QUALITY_PATIENT_EXPERIENCE`. Normal evaluation endpoints cannot retrieve responses belonging to removed surveys.

## Organization contexts

Governed contexts support `HOSPITAL`, `DEPARTMENT`, `CLINIC`, `FLOOR`, `ROOM`, and `SERVICE_POINT`, localized names, an optional parent, activation state, and optimistic versioning. Legacy context enum values remain readable for migration compatibility. Administrators with `department.manage` can list, create, edit, and deactivate contexts.

QR bindings use `contextReference`. The API rejects an unknown or inactive context. Deactivation is rejected while an active QR binding targets the context, preventing silent invalid configuration. Localized selectors display the full hierarchy path and context type; QR detail/history preserve the bound context reference.

## Migration and rollback

Migration `20260815190000_governed_survey_removal_context_hierarchy` is additive. It adds removal state, hierarchy/version fields, generic QR binding references, new context enum values, and the historical-read permission. Existing legacy binding references are backfilled into `context_id` where a matching governed context exists.

Rollback is code rollback plus a forward corrective migration. Dropping columns or enum values is intentionally not scripted because doing so could discard removal, hierarchy, or authorization evidence. Survey restoration is not provided by this workflow; an owner-approved recovery procedure would be required.

## Initial provisioning

Use `pnpm provision:pilot-context -- --type <TYPE> --code <code> --name-tr <text> --name-ar <text> --name-en <text> [--parent-reference <uuid>]`. Provision parents before children. The command is idempotent by machine code and does not embed production identifiers or credentials.
