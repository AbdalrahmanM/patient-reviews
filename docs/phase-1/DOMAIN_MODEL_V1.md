# Domain Model - Version 1

## Model conventions

An **aggregate** is the consistency boundary for one business transaction. A concept is not automatically a table. Opaque internal identifiers are used throughout; public QR codes and human case numbers are separate identifiers. `RESTRICTED` below means `RESTRICTED_SENSITIVE` in `DATA_CLASSIFICATION_V1.md`.

## Aggregate boundaries

| Aggregate root | Owned concepts | Transactional invariants |
| --- | --- | --- |
| Organization | Department, Unit, Floor, Location | Active relationships are explicit; hierarchy changes never rewrite response snapshots |
| InternalUser | ExternalIdentity, UserAssignment, AssignmentScope, ExplicitDeny, DoctorDataEligibility | Authorization changes are effective-dated, default-deny, immediately revocable, and audited |
| Role | Permission | Role-permission configuration is granular and audited; application policy never relies on UI state |
| SurveyTemplate | SurveyVersion draft, translations, questions, options, structured reasons | At most one editable draft; managed Turkish/Arabic/English content |
| Published SurveyVersion | PublicationRecord and immutable published content graph | Publication freezes structure, validation, translations, messages, and content hash |
| QRSource | QRSourceAssignment, QRCodeRotation | Public code is opaque; assignments are effective-dated; changes are prospective |
| AnonymousSurveySession | QRResolutionContext, abuse/session state | Resolution is bounded, non-identifying, and tied to one presentation context |
| SurveyResponse | Answers, contact request/evidence, idempotency evidence | Exact version and submission context; acceptance and case creation are atomic |
| EncryptedPhoneValue | Cryptographic metadata and contact-use state | No plaintext persistence; masked by default; every decryption is authorized and audited |
| FollowUpCase | Triggers, assignments, activities, complaint classification | At most one per response; lowest trigger controls priority; history is append-only |
| ReportDefinition | MetricDefinition references | Only approved metrics and scope-first aggregation |
| ReportRun | ReportSnapshot | Job idempotency and live/snapshot distinction |
| AuditEvent | AuditOutboxEvent | Append-only event meaning and transactional outbox append |
| IntegrationOutboxEvent | Delivery-control state | Safe versioned event meaning is immutable; delivery is retryable |

## Organization and location concepts

| Concept | Purpose / owner / identifiers | State, invariants, lifecycle, relationships | Sensitivity, audit, requirements |
| --- | --- | --- | --- |
| Organization | Tenant/hospital root; Organization aggregate; `organization_id` | Owns departments/floors/locations; active/inactive; deactivation is prospective | INTERNAL; structural mutations audited; `FR-ORG-001`-`005` |
| Department | Primary organizational authorization/reporting boundary; Organization; `department_id` | Unique governed code per organization; may own units and QR sources; restructuring never rewrites history | INTERNAL; manage/deactivate audited and major deactivation step-up; `FR-ORG-*`, `SEC-AUTH-010` |
| Unit | Department subdivision; Organization; `unit_id` | Belongs to one department for an effective interval; assignment inheritance only through the approved department relation | INTERNAL; mutations audited; `FR-ORG-001`-`005` |
| Floor | Explicit physical level; Organization; `floor_id` | Belongs to organization/site; never grants all departments operating there | INTERNAL; mutations audited; `FR-ORG-001`-`005` |
| Location | Physical source point/area; Organization; `location_id` | Explicit department/unit/floor relationships; can be inactive without changing snapshots | INTERNAL; mutations audited; `FR-ORG-001`-`005`, `FR-QR-005` |

## Identity and authorization concepts

| Concept | Purpose / owner / identifiers | State, invariants, lifecycle, relationships | Sensitivity, audit, requirements |
| --- | --- | --- | --- |
| InternalUser | Local authorization principal; InternalUser; `user_id` | JIT-linked, active/disabled; no staff password; disablement immediately denies access | CONFIDENTIAL; provisioning/link/disable/reactivate audited; `SEC-AUTH-002`-`012` |
| ExternalIdentity | Immutable Entra link; InternalUser; `external_identity_id`, tenant ID + object ID natural uniqueness | Only configured tenant; mutable email/display name never authorize; one active link maps to one user | CONFIDENTIAL; link/sign-in outcomes audited; `SEC-AUTH-002`, `003`, `012` |
| Role | Named capability bundle; Role; `role_id`, stable role code | Canonical defaults are approved; changes never silently rewrite historical audit meaning | CONFIDENTIAL; changes and grants audited/step-up; `FR-ACTOR-002`-`011`, `SEC-AUTH-007` |
| Permission | Stable granular capability; Role context; `permission_id`, unique code | Default deny; backend enforced for commands, queries, aggregates, exports, and jobs | CONFIDENTIAL; assignment changes audited; `SEC-AUTH-004`-`010` |
| UserAssignment | Effective role/scope grant; InternalUser; `assignment_id` | `effective_from < expires_at` when temporary; revoked/expired inactive; multiple grants combine in scope | RESTRICTED; grant/revoke/expiry audited; `SEC-AUTH-008`-`010` |
| AssignmentScope | Explicit scope attached to assignment; InternalUser; `assignment_scope_id` | Typed department/unit/floor/location/QR/object/global target; floor/location do not broaden department access | RESTRICTED; mutations audited; `FR-ORG-004`, `SEC-AUTH-008`-`009` |
| ExplicitDeny | Denial overriding any matching grant; InternalUser; `deny_id` | Effective-dated and scope/capability-specific; deny wins after all grants combine | RESTRICTED; create/revoke/expiry audited; `SEC-AUTH-008`-`009` |
| DoctorDataEligibility | Independent eligibility condition for doctor-evaluation detail; InternalUser; `eligibility_id` | Required in addition to permission and scope; expiry/revocation immediate | RESTRICTED; changes audited; `FR-ACTOR-009`-`011`, `SEC-AUTH-008`-`009` |

## Survey-management concepts

| Concept | Purpose / owner / identifiers | State, invariants, lifecycle, relationships | Sensitivity, audit, requirements |
| --- | --- | --- | --- |
| SurveyTemplate | Long-lived survey identity and category; SurveyTemplate; `survey_template_id` | At most one editable draft and one active published version; category doctors/nursing/department/service | INTERNAL; create/change audited; `FR-SURVEY-001`-`006` |
| SurveyVersion | Complete draft or immutable published snapshot; SurveyTemplate when draft, published root after publication; `survey_version_id`, template version number | `DRAFT`, `PUBLISHED`, `WITHDRAWN`; published content cannot mutate; rollback creates a new version | PUBLIC content with INTERNAL lifecycle metadata; publish/withdraw audited; `FR-SURVEY-LC-*` |
| SurveyTranslation | Version-level locale content/messages; SurveyVersion; `(version, locale)` | Turkish/Arabic/English managed content; completeness gate DEC-031; published row immutable | PUBLIC; draft edits/publication audited; `FR-SURVEY-005`, `FR-SURVEY-LC-007`, `NFR-I18N-*` |
| Question | Versioned ordered definition; SurveyVersion; `question_id` | Rating, text, or single choice; required flags/rules frozen at publication; no cross-version metric mixing | PUBLIC; draft edits and publication audited; `FR-SURVEY-002`-`006`, `FR-RESP-004` |
| QuestionTranslation | Locale wording/validation help; Question; `(question, locale)` | Required locale completeness per DEC-031; immutable after publication | PUBLIC; managed-change audit; `NFR-I18N-001`-`006` |
| QuestionOption | Versioned single-choice option with stable code inside exact question version; Question; `option_id` | Order and selectable state frozen after publication | PUBLIC; managed-change audit; `FR-SURVEY-003`, `FR-LOW-009` |
| QuestionOptionTranslation | Locale label; QuestionOption; `(option, locale)` | Translation belongs to exact option version; published immutable | PUBLIC; managed-change audit; `FR-LOW-009`, `NFR-I18N-*` |
| StructuredDissatisfactionReason | Semantic role of a versioned option in the low-rating taxonomy; SurveyVersion/Question | Separate from mandatory free text; includes `Other`; no AI/staff rewrite | PUBLIC code/label, response selection CONFIDENTIAL; changes audited; `FR-LOW-009`, `FR-REPORT-006` |
| PublicationRecord | Evidence of publish/withdraw action; Published SurveyVersion; `publication_record_id` | Publisher, UTC time, source version, number, content hash, note, correlation; append-only evidence | CONFIDENTIAL; always audited; `FR-SURVEY-LC-005`-`007` |

## QR concepts

| Concept | Purpose / owner / identifiers | State, invariants, lifecycle, relationships | Sensitivity, audit, requirements |
| --- | --- | --- | --- |
| QRSource | Managed physical/public entry point; QRSource; `qr_source_id` plus separate public code | `INACTIVE`/`ACTIVE`/`DEACTIVATED`; public code reveals no context; one template can serve many sources | Public code PUBLIC, inventory INTERNAL; lifecycle audited; `FR-QR-001`-`012` |
| QRSourceAssignment | Effective-dated template and organization/location binding; QRSource; `assignment_id` | Non-overlapping active interval per source; relinking is prospective; context fields resolve server-side | INTERNAL; create/relink/deactivate audited; `FR-QR-003`-`010` |
| QRCodeRotation | Append-only code replacement evidence; QRSource; `rotation_id` | Compromised/materially moved code retires; prior code never resolves as active; reason required | CONFIDENTIAL; every rotation audited; `FR-QR-008`-`012` |
| QRResolutionContext | Immutable public-flow snapshot of resolved source, version, and organization context; AnonymousSurveySession | Contains internal references server-side only; expires with session; copied into accepted response snapshot | RESTRICTED; abuse/invalid outcomes use safe audit metadata; `FR-RESP-001`-`003`, `FR-QR-010` |

## Patient-submission concepts

| Concept | Purpose / owner / identifiers | State, invariants, lifecycle, relationships | Sensitivity, audit, requirements |
| --- | --- | --- | --- |
| AnonymousSurveySession | Short-lived server-side public workflow state; AnonymousSurveySession; `session_id` plus non-logged opaque cookie | Created after QR resolution; locale and presentation fixed; expires; is not a patient identity | CONFIDENTIAL; tokens never logged; abuse outcomes recorded safely; `FR-PATIENT-*`, `SEC-DATA-013`-`015` |
| SurveyResponse | Accepted submission root; SurveyResponse; `response_id` | Exact version; immutable source/org snapshot; `ACCEPTED` only in metrics, rejected attempts separate; synthetic/test flag mandatory | RESTRICTED; acceptance correlation but no sensitive audit payload; `FR-RESP-*`, `FR-ORG-005` |
| SurveyAnswer | Answer identity and common provenance; SurveyResponse; `answer_id` | Exactly one typed value subtype matching exact published question; no unknown or duplicate question | RESTRICTED; normally accessed through scoped response; `FR-RESP-004` |
| RatingAnswer | Integer rating value; SurveyResponse; `answer_id` | Range 1-5 under published rule; required values contribute to metrics and <=3 trigger | CONFIDENTIAL; scoped access; `FR-LOW-001`-`008`, `FR-REPORT-005` |
| TextAnswer | Safely preserved patient text; SurveyResponse; `answer_id` | Bounds and low-rating normalization validated; original safely submitted text retained; never logged/events | RESTRICTED; access/export controlled; `FR-LOW-002`-`005`, `SEC-DATA-013` |
| ChoiceAnswer | Selected exact versioned option; SurveyResponse; `answer_id`, `option_id` | One option from the answered question version; low-rating structured reason additional to text | CONFIDENTIAL; scoped access; `FR-LOW-009`, `FR-REPORT-006` |
| ContactRequest | Optional contact-use state; SurveyResponse; `contact_request_id` | Unchecked by default; phone allowed only when requested; withdrawal disables future use | RESTRICTED; request/withdrawal auditable; `FR-PATIENT-008`, `SEC-DATA-009` |
| ContactConsentEvidence | Immutable notice/purpose evidence; ContactRequest; `evidence_id` | Request value, UTC time, locale, notice version, survey version, allowed purpose; append withdrawal evidence | RESTRICTED; immutable/audited; `SEC-DATA-009`-`012` |
| EncryptedPhoneValue | Authenticated ciphertext and key metadata; separate aggregate; `encrypted_phone_id` | E.164 before encryption; never plaintext column; masked projection; lifecycle follows DEC-021/023 | RESTRICTED; every decrypt attempt/outcome audited; `SEC-DATA-004`-`009` |
| SubmissionIdempotencyRecord | Prevents repeat processing; SurveyResponse boundary; `idempotency_record_id`, keyed request digest | Same key+same digest returns prior result; same key+different digest conflicts; token never logged | CONFIDENTIAL; security metadata only; `SEC-DATA-013`-`014`, `FR-RESP-005` |
| AbuseSignal | Privacy-minimized suspicion evidence; AbusePrevention context; `abuse_signal_id` | Allowlisted signal type/severity; no aggressive fingerprint; not an accepted response | CONFIDENTIAL; restricted access/retention DEC-025; `SEC-DATA-014`-`015` |

## Case-management concepts

| Concept | Purpose / owner / identifiers | State, invariants, lifecycle, relationships | Sensitivity, audit, requirements |
| --- | --- | --- | --- |
| FollowUpCase | Service-recovery aggregate; FollowUpCase; `case_id` plus human-safe unique case number | At most one per response; priority from lowest trigger; approved state machine only; snapshot context preserved by response | RESTRICTED; protected mutations audited; `FR-CASE-001`-`010` |
| CaseTrigger | Link from case to every <=3 rating answer; FollowUpCase; `(case_id, answer_id)` | At least one per case; all belong to origin response; immutable evidence | CONFIDENTIAL; scoped with case; `FR-LOW-006`-`008` |
| CaseAssignment | Effective assignment of a case to staff; FollowUpCase; `case_assignment_id` | Assignment is not status; reassignment closes prior interval; assignee must be authorized | RESTRICTED; activity and audit as required; `FR-CASE-002`-`004`, `008` |
| CaseActivity | Business-visible immutable timeline; FollowUpCase; `activity_id` | Append only for creation, assignment, notes, contact, transitions, classification; content is purpose-limited | RESTRICTED; distinct from AuditEvent; `FR-CASE-003`-`004`, `009`-`010` |
| ComplaintClassification | Separate formal classification state; FollowUpCase; `classification_id` | Never automatic; authorized scoped classify/unclassify with reason; history retained | RESTRICTED; always audited and activity-recorded; `FR-CASE-007`, `009` |

## Reporting concepts

| Concept | Purpose / owner / identifiers | State, invariants, lifecycle, relationships | Sensitivity, audit, requirements |
| --- | --- | --- | --- |
| MetricDefinition | Governed metric name, grain, formula, version; Reports; `metric_definition_id` | Matches `METRIC_DICTIONARY_V1.md`; scope before aggregation; UTC/Istanbul calendar rules | INTERNAL; governance changes audited; `FR-REPORT-002`-`007` |
| ReportDefinition | Governed daily/monthly/on-demand specification; Reports; `report_definition_id` | References approved metrics and permitted dimensions; no true participation rate | INTERNAL; changes audited; `FR-REPORT-001`-`011` |
| ReportRun | One scheduled/requested execution; ReportRun; `report_run_id` | Idempotent schedule/request key; scope and cutoff fixed; status recoverable | CONFIDENTIAL; request/outcome audited where protected; `FR-NOTIFY-*`, `NFR-PERF-004` |
| ReportSnapshot | Immutable result metadata/data snapshot distinct from live query; ReportRun; `snapshot_id` | Identifies definition/metric versions, scope, cutoff, generation; regeneration creates a new snapshot | Classification inherits highest included data; access/export audited; `FR-REPORT-010`-`011` |

## Security and integration concepts

| Concept | Purpose / owner / identifiers | State, invariants, lifecycle, relationships | Sensitivity, audit, requirements |
| --- | --- | --- | --- |
| AuditEvent | Structured security/compliance fact; Audit; `event_id` | Approved envelope; append-only; safe identifiers/metadata only; separate from telemetry/activity | CONFIDENTIAL; access/export itself audited; `SEC-AUDIT-001`-`006` |
| IntegrationOutboxEvent | Immutable versioned business event for internal/future delivery; producing module owns meaning; `event_id` | Atomically appended with business change; safe payload; delivery state cannot change event meaning | CONFIDENTIAL by default; payload allowlist; `FR-INT-001`-`006`, `FR-RESP-006` |
| AuditOutboxEvent | Delivery instruction for an AuditEvent; Audit; `audit_outbox_id` | Atomically appended with audit event/protected command; retry/dead-letter separate from event | CONFIDENTIAL; operational changes logged; `SEC-AUDIT-002` |

## Cross-aggregate rules

1. Public presentation is built only from an active QR assignment and active published survey version.
2. Response acceptance validates against the displayed immutable version. When any rating is <=3, the response contains one mandatory response-level free-text explanation and one response-level structured dissatisfaction-reason selection, while the case retains links to every triggering rating answer. The transaction commits response, answers, submission snapshot, idempotency outcome, optional contact records, case/triggers when required, audit records, and applicable outbox events in deliberate transaction boundaries.
3. Authorization queries consume documented Organization and InternalUser interfaces, never their persistence internals.
4. Reports operate on approved read models/queries after policy scope is applied and never redefine metrics.
5. Retention/anonymization may transform or dispose of identifiable values only under DEC-021; it must preserve required referential and audit integrity without assuming indefinite retention.
