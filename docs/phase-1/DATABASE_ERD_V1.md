# Logical Database ERD - Version 1

## Conventions

- This is a logical relational design, not Prisma syntax and not a migration.
- Primary keys are opaque, non-semantic internal identifiers (`*_id`). Human/public identifiers are separately constrained.
- `required` and `optional` below describe logical nullability. All mutable records also carry concurrency/version metadata in implementation; that detail does not change domain meaning.
- UTC timestamps are used. Effective intervals are half-open: `[effective_from, effective_to)`; `effective_to` may be absent for an open interval.
- No generic JSON is used for authorization, reporting, lifecycle, or relationships. JSON is permitted only for schema-allowlisted safe metadata in event envelopes; its schema/version is validated.
- Deletion/anonymization actions remain governed by DEC-021. “Preserve” means preserve referential/history semantics, not retain identifiable data indefinitely.

## 1. Organization and location

```mermaid
erDiagram
  ORGANIZATION ||--o{ DEPARTMENT : contains
  ORGANIZATION ||--o{ FLOOR : contains
  ORGANIZATION ||--o{ LOCATION : contains
  DEPARTMENT ||--o{ UNIT : contains
  DEPARTMENT ||--o{ LOCATION : serves
  UNIT o|--o{ LOCATION : refines
  FLOOR o|--o{ LOCATION : places
```

| Table | Keys, fields, and constraints | Lifecycle, sensitivity, queries/indexes, audit, requirements |
| --- | --- | --- |
| `organization` | PK `organization_id`; req stable code/name/status/created UTC; opt deactivated UTC; unique code; status check | Soft-deactivate pending DEC-021; INTERNAL; lookup by code/status; unique active code; manage/deactivate audit; `FR-ORG-001`-`005` |
| `department` | PK; FK organization; req code/name/status; opt deactivated UTC; unique `(organization_id, code)`; valid status | Prospective changes, snapshots preserved; INTERNAL; indexes organization+status/name; mutations and major deactivation audit/step-up; `FR-ORG-*`, `SEC-AUTH-010` |
| `unit` | PK; FK department; req code/name/status; opt deactivated UTC; unique `(department_id, code)` | Prospective; INTERNAL; department+status index; mutation audit; `FR-ORG-*` |
| `floor` | PK; FK organization; req code/display name/status; opt deactivated UTC; unique organization+code | Does not confer department access; INTERNAL; organization+status index; mutation audit; `FR-ORG-*` |
| `location` | PK; FKs organization, department, optional unit/floor; req code/name/status; check same organization and unit belongs to department | Prospective; INTERNAL; indexes department/unit/floor/status; mutation audit; `FR-ORG-*`, `FR-QR-005` |

## 2. Identity, roles, permissions, and scopes

```mermaid
erDiagram
  INTERNAL_USER ||--o{ EXTERNAL_IDENTITY : links
  INTERNAL_USER ||--o{ USER_ASSIGNMENT : receives
  ROLE ||--o{ USER_ASSIGNMENT : grants
  ROLE ||--o{ ROLE_PERMISSION : contains
  PERMISSION ||--o{ ROLE_PERMISSION : included
  USER_ASSIGNMENT ||--o{ ASSIGNMENT_SCOPE : constrained_by
  INTERNAL_USER ||--o{ EXPLICIT_DENY : denied
  INTERNAL_USER ||--o{ DOCTOR_DATA_ELIGIBILITY : eligible
```

| Table | Keys, fields, and constraints | Lifecycle, sensitivity, queries/indexes, audit, requirements |
| --- | --- | --- |
| `internal_user` | PK; req status, created UTC; opt display metadata, disabled UTC; status check; no password columns | Disable rather than hard-delete pending policy; CONFIDENTIAL; status index; lifecycle audited; `SEC-AUTH-002`-`012` |
| `external_identity` | PK; FK user; req provider, tenant ID, immutable object ID; opt display/email; unique `(provider, tenant_id, object_id)` | Mutable claims never authorize; CONFIDENTIAL; identity lookup unique index; sign-in/link audit; `SEC-AUTH-002`-`003`, `012` |
| `role` | PK; req stable code/name/status/system flag; unique code | Approved canonical codes protected; CONFIDENTIAL; code/status indexes; changes audited/step-up; `FR-ACTOR-002`-`011` |
| `permission` | PK; req stable code/description/data-class; unique code | Governed catalog; CONFIDENTIAL; unique code lookup; changes audited; `SEC-AUTH-007` |
| `role_permission` | Composite PK/FKs role+permission; req grant UTC; unique pair | Removal prospective; CONFIDENTIAL; reverse permission index; audited; `SEC-AUTH-007`-`010` |
| `user_assignment` | PK; FKs user/role; req effective_from/status; opt expires_at/revoked UTC/reason; checks start < expiry and revoked consistency | Effective-dated; RESTRICTED; indexes user+active interval and role; grant/revoke/expiry audit; `SEC-AUTH-008`-`010` |
| `assignment_scope` | PK; FK assignment; req scope type and exactly one typed FK to organization/department/unit/floor/location/QR/object; XOR check; unique assignment+typed target | Deleted only with governed assignment disposition; RESTRICTED; indexes each typed target+assignment; audit; `FR-ORG-004`, `SEC-AUTH-008`-`009` |
| `explicit_deny` | PK; FKs user/permission and typed optional scope; req effective_from/reason/status; opt expiry/revocation; interval and typed-target checks | Effective-dated; RESTRICTED; user+permission+active index; audit every change; `SEC-AUTH-008`-`009` |
| `doctor_data_eligibility` | PK; FK user; req effective_from/status; opt expiry/revocation/reason; interval checks | Independent and effective-dated; RESTRICTED; user+active index; audit; `FR-ACTOR-009`-`011`, `SEC-AUTH-008` |

## 3. Survey templates, versions, translations, questions, and options

```mermaid
erDiagram
  SURVEY_TEMPLATE ||--o{ SURVEY_VERSION : versions
  SURVEY_VERSION ||--o{ SURVEY_TRANSLATION : translates
  SURVEY_VERSION ||--o{ QUESTION : contains
  QUESTION ||--o{ QUESTION_TRANSLATION : translates
  QUESTION ||--o{ QUESTION_OPTION : offers
  QUESTION_OPTION ||--o{ QUESTION_OPTION_TRANSLATION : translates
  QUESTION_OPTION o|--o| DISSATISFACTION_REASON : classifies
  SURVEY_VERSION ||--o{ PUBLICATION_RECORD : evidenced_by
```

| Table | Keys, fields, and constraints | Lifecycle, sensitivity, queries/indexes, audit, requirements |
| --- | --- | --- |
| `survey_template` | PK; req name/category/status; category check; unique governed name/code if introduced | Soft lifecycle; INTERNAL; category/status indexes; create/change audit; `FR-SURVEY-001`-`006` |
| `survey_version` | PK; FK template and optional source version; req version number/state/rules/created UTC; opt published/withdrawn UTC/content hash; unique `(template, version_number)`; one-draft and one-active-published partial uniqueness; state checks | Published fields/content graph immutable; PUBLIC content/INTERNAL lifecycle; template+state index; publish/withdraw audit; `FR-SURVEY-LC-*` |
| `survey_translation` | PK; FK version; req locale/title/thank-you/validation content; unique version+locale; locale allowlist | Published immutable; PUBLIC; version+locale index; edits/publication audit; `FR-SURVEY-005`, `NFR-I18N-*` |
| `question` | PK; FK version; req stable-in-version code/order/type/required flag/rating bounds/rules as applicable; unique version+code and version+order; type-specific checks | Published immutable; PUBLIC; version+order/type indexes; edits/publication audit; `FR-SURVEY-002`-`006` |
| `question_translation` | PK; FK question; req locale/text/validation text; unique question+locale | Published immutable; PUBLIC; lookup question+locale; audit draft edit/publication; `NFR-I18N-*` |
| `question_option` | PK; FK question; req code/order/active-in-version; unique question+code/order | Published immutable; PUBLIC; question+order index; audit; `FR-SURVEY-003`, `FR-LOW-009` |
| `question_option_translation` | PK; FK option; req locale/label; unique option+locale | Published immutable; PUBLIC; option+locale index; audit; `FR-LOW-009` |
| `dissatisfaction_reason` | PK/FK option; req governed reason code and `is_other`; unique `(survey_version, reason_code)` via relation; exactly one Other per taxonomy | Published immutable; PUBLIC taxonomy; version+code index; audit; `FR-LOW-009`, `FR-REPORT-006` |
| `publication_record` | PK; FKs version, publisher, optional source version; req action/version/content hash/UTC/correlation; opt note; unique successful publication per version/action as applicable | Append-only evidence; CONFIDENTIAL; version/time/publisher indexes; mandatory audit; `FR-SURVEY-LC-005`-`007` |

## 4. QR sources, effective-dated assignments, and rotations

```mermaid
erDiagram
  QR_SOURCE ||--o{ QR_SOURCE_ASSIGNMENT : assigned
  QR_SOURCE ||--o{ QR_CODE_ROTATION : rotated
  QR_SOURCE_ASSIGNMENT }o--|| SURVEY_TEMPLATE : selects
  QR_SOURCE_ASSIGNMENT }o--|| DEPARTMENT : resolves
  QR_SOURCE_ASSIGNMENT }o--o| UNIT : resolves
  QR_SOURCE_ASSIGNMENT }o--o| FLOOR : resolves
  QR_SOURCE_ASSIGNMENT }o--o| LOCATION : resolves
```

| Table | Keys, fields, and constraints | Lifecycle, sensitivity, queries/indexes, audit, requirements |
| --- | --- | --- |
| `qr_source` | PK; req non-sensitive label/status/current code reference; public code stored separately as high-entropy lookup representation; status check | No internal context in code; inventory INTERNAL/code PUBLIC; code/status indexes; lifecycle audited; `FR-QR-001`-`012` |
| `qr_public_code` | PK; FK source; req code digest/created UTC/state; opt retired UTC; unique digest; state/retirement checks | Raw printable code handling minimized; rotation retires old record; CONFIDENTIAL lookup material/public presented value; digest index; rotation audit; `FR-QR-001`-`003`, `008`-`012` |
| `qr_source_assignment` | PK; FKs source/template/organization/department and optional unit/floor/location; req effective_from; opt effective_to; interval and relational consistency checks; exclusion/no-overlap per source | Effective-dated/prospective; INTERNAL; source+interval and scope indexes; relink/deactivate audit; `FR-QR-004`-`010` |
| `qr_code_rotation` | PK; FK source, old/new code and actor; req reason/UTC/correlation; unique new code relation | Append-only evidence; CONFIDENTIAL; source+time index; audited; `FR-QR-008`-`012` |

## 5. Responses, answers, structured reasons, and contact evidence

```mermaid
erDiagram
  ANONYMOUS_SURVEY_SESSION ||--o| QR_RESOLUTION_CONTEXT : resolves
  ANONYMOUS_SURVEY_SESSION ||--o| SURVEY_RESPONSE : produces
  SURVEY_RESPONSE ||--|{ SURVEY_ANSWER : contains
  SURVEY_ANSWER ||--o| RATING_ANSWER : rating
  SURVEY_ANSWER ||--o| TEXT_ANSWER : text
  SURVEY_ANSWER ||--o| CHOICE_ANSWER : choice
  CHOICE_ANSWER }o--|| QUESTION_OPTION : selects
  SURVEY_RESPONSE ||--o| CONTACT_REQUEST : requests
  CONTACT_REQUEST ||--|{ CONTACT_CONSENT_EVIDENCE : evidences
  CONTACT_REQUEST ||--o| ENCRYPTED_PHONE_VALUE : protects
  SURVEY_RESPONSE ||--|| SUBMISSION_CONTEXT_SNAPSHOT : captures
  SURVEY_RESPONSE ||--o| SUBMISSION_IDEMPOTENCY : deduplicates
```

| Table | Keys, fields, and constraints | Lifecycle, sensitivity, queries/indexes, audit, requirements |
| --- | --- | --- |
| `anonymous_survey_session` | PK; req server token digest/locale/created/expires/state; opt completed UTC; unique token digest; expiry check | Short-lived under DEC-025; CONFIDENTIAL; token/expiry index; never log token; `FR-PATIENT-*`, `SEC-DATA-014` |
| `qr_resolution_context` | PK/FK session; FKs source/assignment/version/org context; req resolved UTC/context fingerprint | Immutable for session; RESTRICTED; assignment/version indexes; safe abuse audit only; `FR-QR-003`, `FR-RESP-001`-`003` |
| `survey_response` | PK; FKs exact version/session/source; req accepted UTC/status/synthetic flag/test flag/correlation; accepted-state check | Accepted row immutable except governed privacy state; RESTRICTED; indexes version/time/status/test and source/time; no patient content in audit; `FR-RESP-*`, `FR-ORG-005` |
| `submission_context_snapshot` | PK/FK response; req opaque organization/department/unit/floor/location/QR assignment references plus submitted display-context versions/codes needed for history | Immutable; RESTRICTED; department/unit/floor/location+accepted-time indexes; disposition DEC-021; `FR-ORG-005`, `FR-RESP-003` |
| `survey_answer` | PK; FKs response/question; req answer kind; unique response+question; exactly one subtype check enforced transactionally | Immutable accepted evidence; RESTRICTED; response/question indexes; scoped access; `FR-RESP-004` |
| `rating_answer` | PK/FK answer; req integer value; range check against published definition (1-5 Version 1) | Immutable; CONFIDENTIAL; value/answer index and reporting composite through response; `FR-LOW-*`, `FR-REPORT-005` |
| `text_answer` | PK/FK answer; req original safely submitted text and normalized count evidence; length/count checks | Immutable subject to DEC-021 anonymization; RESTRICTED; no general text index by default; never logs/events; `FR-LOW-002`-`005` |
| `choice_answer` | PK/FK answer; FK exact option; req selected UTC; question/option version consistency | Immutable; CONFIDENTIAL; option+response index for reason reporting; `FR-LOW-009`, `FR-REPORT-006` |
| `contact_request` | PK; FK response; req requested flag/purpose/state/created UTC; unique response; phone present only if requested and supplied | Withdrawn state prevents future use; RESTRICTED; state/purpose indexes; request/withdraw audit; `FR-PATIENT-008`, `SEC-DATA-009` |
| `contact_consent_evidence` | PK; FK request/version; req event type/value/UTC/locale/notice version/purpose; unique governed event key | Append-only; RESTRICTED; request+time index; audited; `SEC-DATA-009`-`012` |
| `encrypted_phone_value` | PK; FK request; req ciphertext/authentication tag/key reference+version/algorithm identifier/masked projection/state; no plaintext; one active value per request | Re-encryption creates governed version/evidence; deletion/anonymization DEC-021/023; RESTRICTED; request+state index; decrypt every attempt/outcome audit; `SEC-DATA-004`-`009` |
| `submission_idempotency` | PK; FK optional response/session; req key digest/request digest/state/created/expires; unique key digest; conflict if request digest differs | Expiry DEC-025; CONFIDENTIAL; digest and expiry indexes; tokens never logged; `FR-RESP-005`, `SEC-DATA-014` |
| `abuse_signal` | PK; FK optional session/source; req allowlisted type/severity/time/outcome; opt privacy-minimized network pseudonym; no fingerprint/free text | Retention DEC-025; CONFIDENTIAL; source/type/time indexes; restricted; `SEC-DATA-014`-`015` |

## 6. Follow-up cases, triggers, activities, assignments, and classification

```mermaid
erDiagram
  SURVEY_RESPONSE ||--o| FOLLOW_UP_CASE : creates
  FOLLOW_UP_CASE ||--|{ CASE_TRIGGER : evidenced_by
  CASE_TRIGGER }o--|| RATING_ANSWER : references
  FOLLOW_UP_CASE ||--o{ CASE_ASSIGNMENT : assigned
  FOLLOW_UP_CASE ||--|{ CASE_ACTIVITY : records
  FOLLOW_UP_CASE ||--o{ COMPLAINT_CLASSIFICATION : classified
  INTERNAL_USER ||--o{ CASE_ASSIGNMENT : receives
```

| Table | Keys, fields, and constraints | Lifecycle, sensitivity, queries/indexes, audit, requirements |
| --- | --- | --- |
| `follow_up_case` | PK; unique FK response; req unique case number/status/priority/created UTC; opt first-review/contact/resolved/closed UTC/resolution summary; state/timestamp checks | Approved transitions only; one response max one case; RESTRICTED; indexes status/priority/scope via response/time/assignee read model; status audit; `FR-CASE-*` |
| `case_trigger` | Composite PK/FKs case+rating answer; req trigger value; checks answer belongs to origin response and <=3 | Immutable; CONFIDENTIAL; answer reverse index; `FR-LOW-006`-`008` |
| `case_assignment` | PK; FKs case/assignee/assigner; req effective_from; opt effective_to/reason; non-overlapping active assignment and interval check | Reassignment closes interval; RESTRICTED; case+active and assignee+active indexes; activity/audit; `FR-CASE-002`-`004`, `008` |
| `case_activity` | PK; FK case/actor; req type/UTC/correlation and type-specific normalized child reference or safe summary; no generic sensitive payload | Append-only; RESTRICTED; case+time/type indexes; separate from audit; `FR-CASE-003`-`004`, `009`-`010` |
| `case_internal_note` | PK; one-to-one FK activity; req note body; activity type must NOTE_ADDED; edits append new corrective activity rather than overwrite | Governed disposition DEC-021; RESTRICTED; case traversal via activity; access/activity audit requirements; `FR-CASE-002`-`004` |
| `complaint_classification` | PK; FKs case/actor; req action/classification code/reason/UTC; current state derived or explicitly constrained; no automatic creation | Append-only classification history; RESTRICTED; case+time and classification indexes; audit + activity; `FR-CASE-007`, `009` |

## 7. Audit, outbox, reporting, and job records

```mermaid
erDiagram
  AUDIT_EVENT ||--|| AUDIT_OUTBOX_EVENT : delivered_by
  INTEGRATION_OUTBOX_EVENT ||--o{ OUTBOX_DELIVERY_ATTEMPT : attempts
  AUDIT_OUTBOX_EVENT ||--o{ OUTBOX_DELIVERY_ATTEMPT : attempts
  REPORT_DEFINITION ||--o{ REPORT_RUN : executes
  REPORT_RUN ||--o| REPORT_SNAPSHOT : produces
  REPORT_SNAPSHOT ||--o{ GENERATED_ARTIFACT : renders
  JOB_DEFINITION ||--o{ JOB_RUN : schedules
  JOB_RUN o|--o| REPORT_RUN : invokes
```

| Table | Keys, fields, and constraints | Lifecycle, sensitivity, queries/indexes, audit, requirements |
| --- | --- | --- |
| `audit_event` | PK event ID; req approved envelope fields; opt safe scope/request/auth fields and schema-validated allowlisted metadata; prohibited content check by contract | Application append-only; CONFIDENTIAL; actor/action/time, target/time, correlation indexes; access/export audited; `SEC-AUDIT-*` |
| `audit_outbox_event` | PK; unique FK audit event; req destination contract/state/available UTC; opt claimed/terminal UTC; event meaning not duplicated/mutable | Delivery controls mutable, audit event immutable; CONFIDENTIAL; state+available index; `SEC-AUDIT-002` |
| `integration_outbox_event` | PK; req producer/event type/schema/correlation/occurred UTC and allowlisted safe payload; opt partition key; event meaning columns immutable | Append-only event meaning; CONFIDENTIAL; state managed in separate delivery records; producer/type/time index; `FR-INT-*`, `FR-RESP-006` |
| `outbox_delivery_attempt` | PK; exactly one FK to audit or integration outbox; req attempt number/time/outcome; opt next attempt/safe error code/terminal reason; XOR check; unique outbox+attempt | Operational retry record; no payload mutation; INTERNAL/CONFIDENTIAL; next-attempt/outcome index; `FR-INT-004`-`006`, `SEC-AUDIT-002` |
| `metric_definition` | PK; req stable name/version/grain/formula reference/status; unique name+version | Governed immutable version; INTERNAL; active-name index; changes audited; `FR-REPORT-005`-`007` |
| `report_definition` | PK; req code/version/type/time-zone/status; normalized link table to metric definitions/dimensions; unique code+version | Versioned; INTERNAL; active/type index; changes audited; `FR-REPORT-001`-`011` |
| `report_definition_metric` | Composite PK/FKs report definition+metric definition; req display order; unique order | Versioned with definition; INTERNAL; reverse metric index; `FR-REPORT-002`-`006` |
| `report_run` | PK; FKs definition/requester/job; req requested/cutoff/scope/status/idempotency key; opt started/completed/failure code; unique idempotency key | Recoverable state machine; CONFIDENTIAL; status+requested and requester indexes; request/export audit; `FR-NOTIFY-*`, `NFR-PERF-004` |
| `report_snapshot` | PK; unique FK run; req created UTC/definition version/metric versions/scope/cutoff/content hash; normalized metric-value rows or governed artifact reference | Immutable; inherits highest data class; run/scope/cutoff indexes; access/export audit; `FR-REPORT-011` |
| `report_snapshot_metric` | PK; FK snapshot/metric/dimension keys; req numeric value or explicit unavailable status; unique snapshot+metric+normalized dimension | Immutable; CONFIDENTIAL by aggregation policy; indexes metric/dimension; `FR-REPORT-002`-`006` |
| `generated_artifact` | PK; FK report snapshot/run; req format/blob key/classification/state/created UTC; opt expiry/download state; format check PDF/XLSX | Artifact policy DEC-020/021/030; classification inherits content; authorized-access and download audit; `FR-REPORT-008`-`011` |
| `job_definition` | PK; req stable code/type/time-zone/enabled; schedule details unresolved DEC-018/019; unique code | Config changes audited; INTERNAL; enabled/type index; `FR-NOTIFY-003`-`007` |
| `job_run` | PK; FK definition; req scheduled-for/idempotency key/status; opt attempt/times/failure code; unique definition+scheduled-for | Retry/recovery DEC-019; INTERNAL; status+scheduled index; operational telemetry; `NFR-AVAIL-002` |

## 8. Combined high-level relationships

```mermaid
erDiagram
  ORGANIZATION ||--o{ DEPARTMENT : scopes
  DEPARTMENT ||--o{ QR_SOURCE_ASSIGNMENT : contextualizes
  SURVEY_TEMPLATE ||--o{ SURVEY_VERSION : versions
  SURVEY_TEMPLATE ||--o{ QR_SOURCE_ASSIGNMENT : presented_by
  QR_SOURCE ||--o{ QR_SOURCE_ASSIGNMENT : history
  SURVEY_VERSION ||--o{ SURVEY_RESPONSE : answered_as
  QR_SOURCE ||--o{ SURVEY_RESPONSE : sourced
  SURVEY_RESPONSE ||--|{ SURVEY_ANSWER : contains
  SURVEY_RESPONSE ||--o| FOLLOW_UP_CASE : may_create
  INTERNAL_USER ||--o{ USER_ASSIGNMENT : authorized_by
  FOLLOW_UP_CASE ||--o{ CASE_ACTIVITY : chronicles
  REPORT_DEFINITION ||--o{ REPORT_RUN : executes
  REPORT_RUN ||--o| REPORT_SNAPSHOT : freezes
  SURVEY_RESPONSE ||--o{ INTEGRATION_OUTBOX_EVENT : emits
  AUDIT_EVENT ||--|| AUDIT_OUTBOX_EVENT : queues
```

## Critical database invariants and implementation tests

1. Partial/exclusion constraints enforce one draft, one active published version, unique version numbers, non-overlapping QR assignments, and at most one case per response.
2. Database constraints plus transaction-level validation enforce answer subtype/question compatibility, option/version compatibility, and trigger-answer origin.
3. Accepted response, answers, context snapshot, case/triggers when required, and applicable outbox/audit records commit atomically. A qualifying response has exactly one designated free-text explanation answer and one designated structured-reason choice answer, while every <=3 rating answer is represented in `case_trigger`.
4. Authorization tables support multiple active assignments, typed scopes, explicit deny precedence, independent doctor eligibility, expiry, revocation, and immediate local disablement.
5. Every reporting query begins from accepted, non-test, non-synthetic/rejected metric eligibility and applies authorized scope before aggregation.
6. Phone ciphertext, patient free text, tokens, and session identifiers are excluded from audit, integration-event, telemetry, and email payloads.
7. Published content, response context, case triggers, audit-event meaning, and event payload meaning are immutable from normal application APIs.
