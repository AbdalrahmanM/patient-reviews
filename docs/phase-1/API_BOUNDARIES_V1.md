# Logical API Boundaries - Version 1

## Contract conventions

- Routes are intended logical patterns; they are not framework code and may be refined without changing operation meaning.
- Staff resources use opaque API identifiers. Public operations use only an opaque QR code and opaque anonymous-session/submission references that reveal no internal identity or existence.
- Every external input—path, query, header, cookie, body, file, and code—is server validated. Client validation is a usability layer only.
- Protected lists, details, aggregates, print views, and exports apply permission, active assignments, authorized scope, doctor-data eligibility where applicable, and explicit denies before selection.
- Mutation concurrency uses an opaque version/ETag precondition where relevant. Mutation retries use an idempotency key when duplication would cause harm.

Abbreviations in tables: **RL** = rate-limit class (`PUBLIC_RESOLVE`, `PUBLIC_SESSION`, `PUBLIC_SUBMIT`, `STAFF_READ`, `STAFF_MUTATE`, `SENSITIVE`, `INTERNAL`); **Audit** = `none`, `deny`, `success+deny`, or a named mandatory event. Every protected denial is audited even where the table says `success`.

## Canonical envelope and privacy-safe errors

Successful responses use `{ data, meta? }`; errors use:

```text
{
  "error": {
    "code": "STABLE_CODE",
    "messageKey": "localized.managed.content.key",
    "correlationId": "opaque-safe-id",
    "fieldErrors": [{ "field": "safeFieldName", "code": "STABLE_CODE" }]
  }
}
```

`messageKey` resolves to managed localized patient content on public routes. Public errors never return internal IDs, stack traces, department/location existence, authorization detail, or raw validation values. `fieldErrors` is present only when disclosure is safe.

| Code | Intended HTTP status and rule |
| --- | --- |
| `VALIDATION_ERROR` | 400; allowlisted field errors only |
| `INVALID_OR_UNAVAILABLE_QR` | 404 or 410 mapped to one generic public presentation; never distinguish invalid/expired/rotated/deactivated |
| `SURVEY_VERSION_UNAVAILABLE` | 409/410 generic public message; no version/internal identifier |
| `LOW_RATING_REASON_REQUIRED` | 422; localized reason rule without echoing patient text |
| `CONTACT_PHONE_REQUIRED` | 422 when contact requested without required valid phone |
| `IDEMPOTENCY_CONFLICT` | 409 when the same key is reused with different canonical input |
| `RATE_LIMITED` | 429; safe retry guidance; no detection detail |
| `AUTHENTICATION_REQUIRED` | 401 staff routes only |
| `STEP_UP_AUTHENTICATION_REQUIRED` | 401/403 with safe reauthentication challenge; never on public routes |
| `FORBIDDEN` | 403 permission denial without scope/existence detail |
| `DATA_SCOPE_FORBIDDEN` | 403 staff routes; safe generic message |
| `RESOURCE_NOT_FOUND` | 404 after authorization-safe lookup |
| `VERSION_CONFLICT` | 409/412 stale mutation precondition |
| `INVALID_STATE_TRANSITION` | 409 with allowlisted current/allowed state metadata only for authorized staff |

## A. Public unauthenticated API

| Operation / route | Auth, permission, scope | Input/output and validation | Idempotency, audit, RL, errors | Owner / requirements |
| --- | --- | --- | --- | --- |
| `ResolvePublicQR` `GET /public/qr/{publicCode}` | None; current resolvable code only | Bounded opaque code; returns public resolution token and available locales, never internal context | Safe cache semantics; abuse/invalid signal only; `PUBLIC_RESOLVE`; `INVALID_OR_UNAVAILABLE_QR`, `RATE_LIMITED` | PublicSurvey/QRSources; `FR-QR-001`-`003`, `010`, `FR-PATIENT-003`, `007` |
| `CreateAnonymousSurveySession` `POST /public/sessions` | None; valid resolution token | Locale allowlist TR/AR/EN and resolution token; returns opaque secure session reference and expiry | Client-generated idempotency key; no sensitive audit; `PUBLIC_SESSION`; validation/QR/rate errors | PublicSurvey/AbusePrevention; `FR-PATIENT-001`-`005`, `SEC-DATA-014`-`015` |
| `GetPublishedSurveyPresentation` `GET /public/sessions/{sessionRef}/survey` | None; exact session presentation scope | Valid non-expired session; returns exact published questions, translations, validation rules, direction, and managed messages | Read idempotent; safe unavailable/abuse record; `PUBLIC_SESSION`; unavailable/rate errors | PublicSurvey/SurveyPublication; `FR-SURVEY-002`-`006`, `FR-PATIENT-003`-`005`, `NFR-I18N-*` |
| `SubmitSurveyResponse` `POST /public/sessions/{sessionRef}/responses` | None; exact resolved session/version/source | Typed answers matching exact version; required/range/choice checks; <=3 requires normalized 4-word+20-char+max1000 free text and structured reason; optional explicit contact with valid E.164 candidate; returns opaque completion reference only | Required idempotency key; same digest returns result, different digest conflicts; accepted transaction emits safe events; `PUBLIC_SUBMIT`; all public validation/rate/version/idempotency errors | Responses/Cases/ContactRequests; `FR-RESP-*`, `FR-LOW-*`, `FR-PATIENT-005`, `008`, `SEC-DATA-004`-`009` |
| `GetLocalizedCompletion` `GET /public/completions/{completionRef}` | None; one opaque completion capability | Bounded reference and locale; returns managed thank-you/result only, no response/case/internal ID | Idempotent; none; `PUBLIC_SESSION`; generic not-found/rate errors | PublicSurvey; `FR-PATIENT-006`-`007`, `NFR-I18N-005` |

## B. Authenticated staff API - organization, surveys, QR, and authorization

| Operation / route | Auth, permission, scope | Input/output and validation | Idempotency, audit, RL, errors | Owner / requirements |
| --- | --- | --- | --- | --- |
| `ListOrganizationStructure` `GET /staff/organization` | Entra session; `department.read`; authorized scope | Filters/pagination bounded; returns scope-filtered hierarchy | Idempotent; deny audit; `STAFF_READ`; auth/forbidden/validation | Organization; `FR-ORG-*`, `SEC-AUTH-*` |
| `CreateDepartment` `POST /staff/departments` | `department.manage`; Global | Code/name/status validation; returns opaque department resource | Idempotency required; success+deny audit; `STAFF_MUTATE` | Organization; `FR-ORG-001`-`003` |
| `UpdateDepartment` `PATCH /staff/departments/{id}` | `department.manage`; Global; step-up for major deactivation | Allowlisted changes, referential checks, version precondition | Idempotency/version; mandatory audit; `SENSITIVE` when major; conflict/step-up/state errors | Organization; `FR-ORG-*`, `SEC-AUTH-010` |
| `ManageUnitFloorLocation` `POST/PATCH /staff/{resourceType}` | `department.manage`; Global | `resourceType` is allowlisted to units, floors, or locations; typed request; organization/department/unit/floor consistency; no implicit scope broadening | Idempotency/version; audit; `STAFF_MUTATE`; validation/conflict | Organization; `FR-ORG-001`-`005` |
| `ListSurveyTemplates` `GET /staff/surveys` | `survey.read`; Global | Bounded filters; templates/draft/published summaries | Idempotent; deny audit; `STAFF_READ` | Surveys; `FR-SURVEY-001`-`006` |
| `CreateSurveyTemplate` `POST /staff/surveys` | `survey.create`; Global | Category/name/languages/initial draft; validates one draft | Idempotency required; audit; `STAFF_MUTATE` | Surveys; `FR-SURVEY-*` |
| `EditSurveyDraft` `PATCH /staff/surveys/{id}/draft` | `survey.edit_draft`; Global | Ordered typed questions/rules; one draft; no published mutation; version precondition | Idempotency/version; audit; `STAFF_MUTATE`; conflict/validation | Surveys; `FR-SURVEY-*`, `FR-SURVEY-LC-001`-`003` |
| `ManageSurveyTranslations` `PUT /staff/surveys/{id}/draft/translations/{locale}` | `survey.translation.manage`; Global | Locale/content/length/managed-message validation; Arabic RTL metadata | Idempotency/version; audit; `STAFF_MUTATE` | Surveys; `FR-SURVEY-005`, `FR-SURVEY-LC-007`, `NFR-I18N-*` |
| `PreviewSurveyDraft` `POST /staff/surveys/{id}/draft/preview` | `survey.read`; Global | Validates and returns non-public preview marked draft | Idempotent computation; deny audit; `STAFF_READ`; validation | Surveys; `FR-SURVEY-LC-001`-`003`, `NFR-ACCESS-*` |
| `PublishSurveyVersion` `POST /staff/surveys/{id}/publish` | `survey.publish`; Global | Expected draft version, optional note/source; completeness and content-hash validation | Required idempotency/version; publication+audit+outbox atomic; `STAFF_MUTATE`; conflict/state/DEC-031 gate | SurveyPublication; `FR-SURVEY-LC-*` |
| `WithdrawSurveyVersion` `POST /staff/surveys/{id}/withdraw` | `survey.publish`; Global | Expected active version, governed reason; prospective only | Required idempotency/version; mandatory audit/event; `STAFF_MUTATE`; state conflict | SurveyPublication; `FR-SURVEY-006`, `FR-SURVEY-LC-004`-`006` |
| `ListQRSources` `GET /staff/qr-sources` | `qr_source.read`; Global | Bounded inventory filters; internal assignment/history authorized to SA | Idempotent; deny audit; `STAFF_READ` | QRSources; `FR-QR-*` |
| `CreateOrActivateQRSource` `POST /staff/qr-sources` | `qr_source.manage`; Global | Non-sensitive label and valid effective assignment to active published survey context; public code generated server-side | Required idempotency; lifecycle audit/event; `STAFF_MUTATE` | QRSources; `FR-QR-001`-`008` |
| `RelinkQRSource` `POST /staff/qr-sources/{id}/relink` | `qr_source.manage`; Global | New effective-dated assignment; no interval overlap; material-move rotation rule | Required idempotency/version; audit/event; `STAFF_MUTATE`; validation/conflict/state | QRSources; `FR-QR-008`-`011` |
| `DeactivateQRSource` `POST /staff/qr-sources/{id}/deactivate` | `qr_source.manage`; Global | Effective time/reason; prospective | Idempotency/version; audit/event; `STAFF_MUTATE` | QRSources; `FR-QR-008`-`010` |
| `RotateQRSourceCode` `POST /staff/qr-sources/{id}/rotate` | `qr_source.manage`; Global | Governed trigger/reason; server generates replacement; old code retired atomically | Required idempotency; audit/event; `SENSITIVE`; conflict/state | QRSources; `FR-QR-008`-`012` |
| `ListUsersAndAssignments` `GET /staff/users` | `user.read`; Global | Bounded filters; no tokens/session data | Idempotent; deny audit; `STAFF_READ` | Users; `SEC-AUTH-003`-`009` |
| `ManageUserLifecycle` `POST/PATCH /staff/users` | `user.manage`; Global; step-up when authorization changes | Provision/disable/reactivate with configured-tenant identity reference and version | Idempotency/version; mandatory audit; `SENSITIVE` | Users/Identity; `SEC-AUTH-003`, `010`, `012` |
| `ManageRole` `POST/PATCH /staff/roles` | `role.manage`; Global; step-up | Stable code and permission-set validation; canonical protections | Idempotency/version; mandatory audit; `SENSITIVE` | Authorization; `FR-ACTOR-002`-`011`, `SEC-AUTH-007` |
| `ManageUserAssignment` `POST/PATCH /staff/users/{id}/assignments` | `permission.assign`; Global; step-up | Role, typed scopes, effective/expiry, deny and doctor eligibility handled explicitly; valid intervals | Required idempotency/version; mandatory audit; `SENSITIVE` | Users/Authorization; `SEC-AUTH-008`-`010` |
| `ReadAuditEvents` `GET /staff/audit-events` | `audit.read`; Global | Bounded allowlisted filters/pagination; returns safe envelope only | Idempotent; access/export audit; `SENSITIVE`; auth/forbidden/validation | Audit; `SEC-AUDIT-003`-`006` |

## B. Authenticated staff API - responses and cases

| Operation / route | Auth, permission, scope | Input/output and validation | Idempotency, audit, RL, errors | Owner / requirements |
| --- | --- | --- | --- | --- |
| `ListScopedResponses` `GET /staff/responses` | `response.read`; assigned/global; plus `doctor_response.read`+eligibility for doctor detail | Bounded date/survey/scope filters; masked contact only if separately permitted; scope before query | Idempotent; deny audit; `STAFF_READ`; scope-safe not found | Responses; `FR-ACTOR-*`, `SEC-AUTH-*`, `FR-RESP-*` |
| `ViewScopedResponse` `GET /staff/responses/{id}` | Same as list, object within authorized scope | Exact version/context/answers; patient text only to authorized reader; doctor redaction enforced | Idempotent; deny audit; `STAFF_READ` | Responses; `FR-RESP-*`, `SEC-DATA-013` |
| `ExportScopedResponses` `POST /staff/response-exports` | `response.export`; authorized scope; step-up if large per DEC-020 | Format XLSX/PDF, bounded approved filters/purpose; scope selected before generation | Required idempotency; export audit; `SENSITIVE`; step-up/validation | Reports/Responses; `FR-REPORT-008`-`010`, `SEC-AUTH-010` |
| `ListScopedCases` `GET /staff/cases` | `case.read`; assigned/global/medical/non-doctor scope as role | Bounded status/priority/date/assignment filters; doctor fields excluded without eligibility | Idempotent; deny audit; `STAFF_READ` | Cases; `FR-CASE-*`, `SEC-AUTH-*` |
| `ViewCase` `GET /staff/cases/{id}` | `case.read`; object scope; doctor eligibility if applicable | Case, triggers, timeline, masked contact only with permission; no implicit decrypt | Idempotent; deny audit; `STAFF_READ` | Cases/ContactRequests; `FR-CASE-002`-`009`, `SEC-DATA-007`-`008` |
| `AssignCase` `POST /staff/cases/{id}/assignments` | `case.assign`; object scope | Authorized assignee, reason, expected case version; assignment not status | Idempotency/version; activity+audit+event atomic; `STAFF_MUTATE`; forbidden/conflict | Cases; `FR-CASE-003`-`004`, `008` |
| `UpdateCaseStatus` `POST /staff/cases/{id}/transitions` | Permission by command: `case.update_status`, `case.close`, or `case.reopen`; object scope | Exact allowed transition; closure summary/reopen reason mandatory; expected version | Idempotency/version; activity+audit+event atomic; `STAFF_MUTATE`; `INVALID_STATE_TRANSITION` | Cases; `FR-CASE-006`, `008`-`010` |
| `AddInternalNote` `POST /staff/cases/{id}/notes` | `case.add_internal_note`; object scope | Bounded sanitized note; no mutation of prior note; expected case version | Idempotency/version; activity plus required audit policy; `STAFF_MUTATE` | Cases; `FR-CASE-002`-`004`, `008` |
| `ClassifyComplaint` `POST /staff/cases/{id}/complaint-classifications` | Explicit eligible classification permission `[DECISION REQUIRED: DQ-001]`; object scope | classify/unclassify action, governed code/reason, expected version; never automatic | Idempotency/version; activity+mandatory audit; `SENSITIVE` | Cases; `FR-CASE-007`, `009` |
| `RequestPhoneDecryption` `POST /staff/cases/{id}/contact-phone/decryptions` | `phone.decrypt`; object scope; eligible SA/scoped DM/QPE; step-up | Purpose confirmation and fresh authentication; returns plaintext only in non-cacheable response, never persisted/logged | Never replay plaintext; unique request correlation; every attempt/outcome audit; `SENSITIVE`; step-up/forbidden/not-found | ContactRequests; `SEC-DATA-004`-`009` |
| `RecordContactOutcome` `POST /staff/cases/{id}/contact-activities` | `case.record_contact`; object scope | Governed outcome/time/safe note; contact must be active/not withdrawn | Idempotency/version; activity+audit/event; `STAFF_MUTATE`; invalid state | Cases/ContactRequests; `FR-CASE-003`, `008`-`010`, `SEC-DATA-009` |

## B. Authenticated staff API - reporting

| Operation / route | Auth, permission, scope | Input/output and validation | Idempotency, audit, RL, errors | Owner / requirements |
| --- | --- | --- | --- | --- |
| `GetApprovedKPIs` `GET /staff/reports/kpis` | `report.read`; authorized scope; doctor eligibility where metric exposes doctor data | Approved metric names/period/scope only; authorization before aggregation; null for zero denominator | Idempotent; deny audit; `STAFF_READ` | Reports; `FR-REPORT-004`-`007` |
| `GetTrends` `GET /staff/reports/trends` | `report.read`; authorized scope | Governed daily/weekly/monthly periods, Europe/Istanbul boundaries, version grouping | Idempotent; deny audit; `STAFF_READ` | Reports; `FR-REPORT-003`-`005` |
| `GetDepartmentComparison` `GET /staff/reports/comparisons/departments` | `report.read`; authorized comparative scope | Only departments simultaneously authorized; approved metric | Idempotent; deny audit; `STAFF_READ`; scope forbidden | Reports; `FR-REPORT-003`-`005` |
| `GetLocationFloorComparison` `GET /staff/reports/comparisons/locations` | `report.read`; authorized department plus explicit physical scopes | Bounded dimensions; floor never broadens department data | Idempotent; deny audit; `STAFF_READ` | Reports; `FR-REPORT-002`-`005` |
| `RequestReportExport` `POST /staff/report-exports` | `report.export` or `report.print`; authorized scope; step-up when large | Approved definition/period/format/purpose; no arbitrary columns; CSV not a Version 1 output | Required idempotency; mandatory audit; `SENSITIVE` | Reports; `FR-REPORT-008`-`011` |
| `AccessGeneratedReport` `GET /staff/report-artifacts/{id}` | `report.read` plus applicable export/print permission; original scope still authorized | Reauthorize at access time; returns authorized stream or expiring Blob access under DEC-020/030 | Idempotent, non-cacheable as required; access/download audit; `SENSITIVE` | Reports; `FR-REPORT-008`-`011` |

## C. Worker and internal application interfaces

These are not public Internet routes. If represented as HTTP, they require workload identity, private ingress, replay protection, and the same application contracts; an in-process/queue invocation may be used later without changing semantics.

| Operation | Authentication/scope | Contract and idempotency | Audit/owner/requirements |
| --- | --- | --- | --- |
| `RunDailyReports(scheduleKey, cutoff)` | Worker identity; per-recipient authorized scope computed at run time | Unique definition+schedule key; approved metrics; resume-safe run states | Report generation event; Reports; `FR-REPORT-001`-`006`, `FR-NOTIFY-003`-`007` |
| `RunMonthlyReports(scheduleKey, cutoff)` | Worker identity | Same; Europe/Istanbul month boundaries and prior-period comparison | Reports; `FR-REPORT-001`-`006` |
| `DeliverReportNotification(reportRunId)` | Worker identity; recipient scope revalidated | No patient details; idempotent delivery key and persisted attempts | Notifications; `FR-NOTIFY-002`-`007` |
| `DispatchIntegrationOutbox(batchClaim)` | Worker identity; connector contract allowlist | Claim/lease, idempotent consumer key, bounded attempts, no event mutation | Integrations; `FR-INT-003`-`006` |
| `DispatchAuditOutbox(batchClaim)` | Worker identity; approved sink only | Claim/lease, retry, terminal-failure alert; event immutable | Audit; `SEC-AUDIT-002`, `006` |
| `FinalizeGeneratedArtifact(runId, stagedObject)` | Worker identity; original requested scope | Verify content hash/classification; transition staged to ready exactly once | Reports/Audit; `FR-REPORT-008`-`011` |

## D. Future integration interfaces - outside Version 1

No future connector is enabled in Version 1. HIS, Teams, Power BI, SMS/WhatsApp, and visit-token generation may later consume explicit versioned contracts after scope/privacy/security approval. They must authenticate as approved integration actors, validate every message, enforce least privilege, use idempotency/correlation, and never read core tables. No public endpoint is reserved merely to imply delivery.

## Validation and error-test obligations

Every operation requires positive and negative tests for malformed input, over-size input, stale version, idempotent retry/conflict, missing permission, expired/revoked assignment, explicit deny, cross-scope access, doctor-data ineligibility, safe not-found behavior, and prohibited data in logs/audit/events. Public tests additionally verify that invalid, expired, rotated, and deactivated QR codes are indistinguishable and localized.
