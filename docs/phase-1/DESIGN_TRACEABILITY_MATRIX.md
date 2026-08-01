# Phase 1A Design Traceability Matrix

## Method and completeness

Every SRS Version 1 requirement is mapped exactly once below by its contiguous family range. Each displayed numeric range is inclusive. The verification script compares the expanded ranges with the identifiers extracted from `SRS_V1.md`; omissions and duplicates fail the Phase 1A gate.

Abbreviations: **DM** domain model, **ERD** database design, **MB** module boundaries, **API** API boundaries, **CTX** context/containers, **INT** integration architecture, **DC** data classification. Implementation phases follow the approved roadmap; design artifacts do not implement the behavior.

| SRS requirements (inclusive) | Domain / logical entity | Module and API operation | Security control / diagram | Future phase / planned test |
| --- | --- | --- | --- | --- |
| `FR-SCOPE-001`-`008` | Platform/container boundaries; future persistence | Web/API/Worker composition (Phase 2) | CTX container/trust diagrams; Modular Monolith conformance | Phase 2, 10-11; architecture, build, deployment |
| `FR-UI-001`-`003` | Public presentation and shared-dashboard boundary | PublicSurvey; shared staff API | CTX traffic separation; accessible authorization-dependent UI | Phase 4-8; E2E, accessibility, authorization |
| `FR-ACTOR-001`-`011` | InternalUser, Role, Permission, assignments, eligibility | Identity/Users/Authorization; staff operations | DM/ERD identity; central policy | Phase 3; unit, negative authorization, E2E |
| `FR-ORG-001`-`005` | Organization, Department, Unit, Floor, Location, response snapshot | Organization; manage/list structure | ERD organization + combined; mutation audit and immutable history | Phase 3-6; unit, database integration, scope E2E |
| `FR-SURVEY-001`-`006` | Template, version, translations, questions/options | Surveys; create/edit/translate/preview | ERD survey; Super-Admin and managed-content controls | Phase 4; unit, integration, i18n E2E |
| `FR-RESP-001`-`006` | Response, typed answers, snapshot, idempotency, outbox | Responses; submit/list/view/export | ERD response; public validation, atomic transaction, safe events | Phase 5-7; unit, transaction integration, E2E, security |
| `FR-SURVEY-LC-001`-`007` | SurveyVersion, PublicationRecord | SurveyPublication; publish/withdraw | ERD survey; immutability/content hash/audit | Phase 4; lifecycle unit, DB integration, E2E; DEC-031 gate |
| `FR-QR-001`-`012` | QRSource, public code, assignment, rotation, resolution context | QRSources/PublicSurvey; resolve/manage/relink/deactivate/rotate | ERD QR; generic errors, effective dates, no context in URL | Phase 4-5; unit, integration, E2E, abuse/security; DEC-025 |
| `FR-PATIENT-001`-`008` | AnonymousSession, response, contact/evidence | PublicSurvey/Responses/ContactRequests; all five public operations | CTX public boundary; API localized safe errors; DC | Phase 5-6; mobile/accessibility/i18n/privacy E2E |
| `FR-LOW-001`-`009` | Rating/Text/Choice answers, structured reason, case triggers | Responses/Cases; submit | DM/ERD answer/case rules; backend authority | Phase 5-6; validation/property/unit, transaction integration, E2E |
| `FR-CASE-001`-`010` | FollowUpCase, Trigger, Assignment, Activity, Classification | Cases; list/view/assign/transition/note/classify/contact | ERD case; scoped commands, separate audit/activity | Phase 6-8; state-machine unit, DB/authorization integration, E2E |
| `FR-REPORT-001`-`011` | MetricDefinition, ReportDefinition/Run/Snapshot/Artifact | Reports; KPI/trend/comparison/export/artifact | ERD report; scope-first aggregation, step-up/export audit | Phase 8-9; metric unit, aggregate integration, export E2E; DEC-020/030 |
| `FR-NOTIFY-001`-`007` | Notification/delivery and JobRun design | Notifications/Worker internal operations | CTX external email boundary; no patient detail | Phase 7/9; job/idempotency/integration/E2E; DEC-018/019 |
| `SEC-AUTH-001`-`012` | ExternalIdentity, InternalUser, policy aggregates | Identity/Users/Authorization; every protected API | ERD identity; permission+assignment+scope+eligibility+no deny; step-up | Phase 3/10; unit, integration, negative E2E/security; DEC-017 |
| `SEC-DATA-001`-`016` | Contact/ciphertext, session/idempotency/abuse, classifications | All external adapters; ContactRequests/AbusePrevention | CTX trust; API validation/error model; DC handling | Phase 3-11; validation, privacy, crypto, abuse, penetration; DEC-021/023/025/027 |
| `SEC-AUDIT-001`-`006` | AuditEvent/AuditOutbox, distinct CaseActivity/telemetry | Audit append/query/delivery ports | ERD audit; approved safe envelope and transactional append | Phase 3-10; transaction, immutability, payload security; DEC-021/024 |
| `NFR-I18N-001`-`006` | Versioned translations/managed messages | Surveys/PublicSurvey/Reports | API localized errors; DC; RTL boundary | Phase 4-5/9; i18n, RTL visual/E2E; DEC-031 |
| `NFR-ACCESS-001`-`003` | Presentation contract only | Web consumes public/staff APIs | CTX web boundary; semantic/keyboard/status requirements | Phase 4-9; accessibility automated/manual/print; DEC-031 |
| `NFR-PERF-001`-`004` | Bounded sessions/requests and async ReportRun | PublicSurvey/Reports/Worker | API request bounds and RL classes; CTX | Phase 5/9/12; performance, usability, load, job E2E |
| `NFR-AVAIL-001`-`002` | JobRun/outbox delivery recovery model | Worker/Integrations/Notifications | CTX data/services; INT retry lifecycle | Phase 9-11; recovery, restore, resilience; DEC-019/028 |
| `NFR-OPS-001` | Operational ownership metadata/runbooks (later design) | Platform operations, all modules | CTX telemetry; INT terminal failure | Phase 10-12; operational readiness/game day; DEC-029 |
| `FR-INT-001`-`006` | IntegrationOutboxEvent and attempts | Integrations; append/dispatch; future connectors only | INT envelope/compatibility/safe payload; CTX future boundary | Phase 6/future; transaction and contract tests; future scope approval |
| `FR-EXCL-001`-`012` | Explicit absence; future seams only | No Version 1 module operation implements exclusions | CTX/INT dashed future boundaries; MB no Microservices | Version 1 conformance test/review; future requires scope decision/ADR |

## Artifact-to-artifact trace

| Design concern | Source baseline | Phase 1A evidence |
| --- | --- | --- |
| Architecture/stack | `FR-SCOPE-*`, DEC-001 precedence, DL-001-003/041-042 | CTX, MB, README |
| Authorization | `FR-ACTOR-*`, `SEC-AUTH-*`, DEC-003/004/005/016 | DM identity concepts, ERD identity section, MB Authorization, API protected operations |
| Survey/QR history | `FR-SURVEY-*`, `FR-SURVEY-LC-*`, `FR-QR-*`, DEC-009/010 | DM aggregates, ERD sections 3-5, API admin/public operations |
| Response/case atomicity | `FR-RESP-*`, `FR-LOW-*`, `FR-CASE-*`, DEC-007/008/011/015 | DM/ERD response+case, MB transactions, API submit/case operations |
| Privacy/audit | `SEC-DATA-*`, `SEC-AUDIT-*`, DEC-013/022/024 | DC, ERD audit/contact, MB Contact/Audit, INT prohibited payloads |
| Metrics/reporting | `FR-REPORT-*`, `FR-NOTIFY-*`, DEC-014 | DM/ERD reporting, MB Reports/Notifications, API reporting/internal operations |
| Future integrations/exclusions | `FR-INT-*`, `FR-EXCL-*` | CTX future boundaries, INT future table, MB Integrations prohibition |

## Planned implementation evidence

When implementation starts, this matrix must add concrete module paths, migrations, API contract files, test IDs, and ADRs without removing the SRS mapping. “Design mapped” does not mean implemented or tested.
