# Phase 1 Design Traceability Matrix

## Method and completeness

Every SRS Version 1 requirement is mapped exactly once below by its contiguous family range. Each displayed numeric range is inclusive. The authoritative inventory is **171 requirements across 23 families**. The verification matcher permits digits in family names so `NFR-I18N-001` through `NFR-I18N-006` cannot be omitted. Expanded-range comparison against `SRS_V1.md` yields 171 mapped, zero missing, zero extra and zero duplicate IDs; see `SRS_TRACEABILITY_RECONCILIATION.md`.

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

## Phase 1B security/workflow crosswalk

The Phase 1A rows above provide domain concept, logical entity, module, API operation, control/diagram, implementation phase, and planned test category for every SRS ID. This supplemental crosswalk adds workflow, threat/control, security-design document, and concrete planned security-test IDs without duplicating requirement coverage.

| SRS family | Workflow IDs | Threat/control IDs | Phase 1B design evidence | Planned security tests / implementation phase |
| --- | --- | --- | --- | --- |
| `FR-SCOPE-001`-`008`, `FR-UI-001`-`003` | Category diagrams; all workflow boundaries | TB-01..15, TH-SUP-001..003 | Threat model, identity/session, data protection, review report | ST-SCA/SECRET/SAST/CONT; P2-11 |
| `FR-ACTOR-001`-`011` | WF-AUTH-001..015, WF-CASE-004/017, WF-REPORT-004/005/008 | TH-SPF-001..003, TH-EOP-001..008, TH-ID-002/004 | Identity/session, threat model | ST-AUTH-001..005, ST-ID-001/002, ST-SES-001..003; P3-8 |
| `FR-ORG-001`-`005` | WF-ADMIN-013/014/017, WF-AUTH-011 | TH-TMP-003, TH-EOP-006, TH-ID-002 | Workflow, threat, failure FS-024/025/040 | ST-AUTH-003, ST-QR-002; P3-6 |
| `FR-SURVEY-001`-`006`, `FR-SURVEY-LC-001`-`007` | WF-ADMIN-001..011 | TH-TMP-005/006, TH-REP-001 | Workflow, audit catalog, threat model | ST-VAL-001, ST-XSS-001, ST-AUD-001; P4 |
| `FR-QR-001`-`012` | WF-PUBLIC-001/002/020, WF-ADMIN-012..017 | TH-TMP-003/004, TH-ID-006, TH-ABUSE-002, TH-DOS-001 | Abuse prevention, workflow, failures FS-001/003/039 | ST-QR-001/002, ST-ABUSE-001; P4-5 |
| `FR-PATIENT-001`-`008`, `FR-RESP-001`-`006` | WF-PUBLIC-003..020, WF-AUDIT-003 | TH-TMP-001/006/014, TH-REP-003, TH-PRIV-001, TH-ABUSE-003/004 | Workflow, abuse, data protection, failures FS-002/005..017 | ST-DOM-001, ST-VAL-001, ST-IDEM-001, ST-DUP-001, ST-CRYPTO-002; P5-6 |
| `FR-LOW-001`-`009` | WF-PUBLIC-007..011, WF-CASE-001..003 | TH-TMP-001/002/006 | Workflow, threat, failure FS-012/013/036 | ST-DOM-001, ST-XSS-001; P5-6 |
| `FR-CASE-001`-`010` | WF-CASE-001..017, WF-AUDIT-009 | TH-TMP-002/007, TH-REP-002, TH-EOP-006..008 | Workflow, audit, failures FS-037/038 | ST-DOM-002, ST-AUTH-003/004, ST-BOLA-001, ST-AUD-001; P6-8 |
| `FR-REPORT-001`-`011`, `FR-NOTIFY-001`-`007` | WF-REPORT-001..015 | TH-TMP-009..012, TH-REP-004, TH-ID-004/005/007, TH-DOS-004/005 | Background jobs, audit, failures FS-018..020/027..031/040 | ST-REPORT-001, ST-EXPORT-001..003, ST-WORK-001, ST-MAIL-001; P7-9 |
| `SEC-AUTH-001`-`012` | WF-AUTH-001..015, WF-DATA-002..005/008 | TH-SPF-001..005, TH-EOP-001..009 | Identity/session, threat model, failures FS-021..026 | ST-AUTH-001..005, ST-ID-001/002, ST-SES-001..003, ST-CSRF-001; P3/10 |
| `SEC-DATA-001`-`016` | All external workflows; WF-DATA-001..011 | TH-TMP-006/008/010/011/014/015, TH-ID-001/003/005/008..010, TH-PRIV-001..004 | Data protection, abuse prevention, threat model | ST-VAL/XSS/INJ/SSRF/CRYPTO/PHONE/LOG/EXPORT/BACKUP; P3-12 |
| `SEC-AUDIT-001`-`006` | WF-AUDIT-001/003/008..010 and all sensitive workflows | TH-TMP-007, TH-REP-001..004, TH-ID-001 | Audit/monitoring, workflow, failures FS-014/016/029 | ST-AUD-001..003, ST-LOG-001; P3-10 |
| `NFR-I18N-001`-`006`, `NFR-ACCESS-001`-`003` | WF-PUBLIC-004/005/008..011/018/019, WF-ADMIN-005..008 | TH-TMP-006, TH-ABUSE-005 | Workflow, abuse, data protection | ST-ABUSE-002, ST-XSS-001; P4-5/9; DEC-031 evidence |
| `NFR-PERF-001`-`004`, `NFR-AVAIL-001`-`002`, `NFR-OPS-001` | WF-PUBLIC-001..020, WF-REPORT-001..015, WF-AUDIT-004..007 | TH-DOS-001..005, TH-SUP-001..003 | Background jobs, failures FS-001..040, security strategy | ST-ABUSE/WORK/FAIL/SCA/SECRET/DAST/CONT/PEN/BACKUP; P5-12 |
| `FR-INT-001`-`006` | WF-AUDIT-002/004..007 | TH-TMP-013, TH-REP-004, TH-SPF-005 | Audit/monitoring, background jobs, failure FS-032 | ST-OUT-001/002; P6/9/future contracts |
| `FR-EXCL-001`-`012` | No V1 operational workflow; future boundary only | TH-TMP-015, TH-ABUSE-002, TH-SUP-002 | Threat model TB-13, abuse future-token section, review report | Scope/conformance review; future only |

## Phase 1C UX crosswalk

The detailed field-level crosswalk is `UX_TRACEABILITY_MATRIX.md`. The following rows connect the existing architecture/security design to the Phase 1C presentation evidence without changing any SRS mapping.

| SRS concern | Phase 1C screens/patterns | Interaction/accessibility evidence | Planned implementation evidence |
| --- | --- | --- | --- |
| Public QR, language, survey and submission | `PT-QR-*`, `PT-LANG-*`, `PT-SURVEY-*`, `PT-SUBMIT-*` | UX-ST-008..015/020/025/027..029/038..043; AX-001..015 | Phase 5 mobile/i18n/a11y/idempotency/security E2E |
| Low rating, structured reason and mandatory explanation | `PT-SURVEY-005`, `PT-LOW-001`..`007` | UX-ST-005/014; AX-003/004/011/012 | ST-DOM-001, ST-VAL-001, ST-XSS-001; P5-6 |
| Contact, phone and withdrawal | `PT-CONTACT-*`, `DM-PHONE-001`, `QPE-PHONE-001` | UX-ST-026/032..034; AX-002/004..006 | ST-CRYPTO-001/002, ST-PHONE-001; P5-7/10 |
| Shared dashboard, roles and scope | All `AD/DM/SM/CMO/QPE-*`; role-navigation matrix | UX-ST-018/019/024/026/035; AX-001/002/005/006 | ST-AUTH-001..005, ST-BOLA-001; P3-9 |
| Survey/QR/user administration | `AD-SURVEY-*`, `AD-QR-*`, `AD-USER-*`, `AD-ROLE-001` | UX-ST-014/021/026/036/037; AX-002/004/006 | lifecycle, concurrency, step-up, audit E2E; P3-4 |
| Case workflow and complaint distinction | `DM-CASE-*`, `CMO-CASE/CLASS-*`, `QPE-CASE/CLASS-*` | UX-ST-021..023/034; AX-001/002/004/005 | ST-DOM-002, ST-AUTH-003/004, ST-BOLA-001; P6-8 |
| Reports, notifications and artifacts | `SM-*`, `CMO-REPORT-001`, `QPE-REPORT/EXPORT-*`, `DM-PRINT/EXPORT/REPORT-*`, `PX-*` | UX-ST-008/016/017/026/030/031/035; AX-005/007/010/012/014 | ST-REPORT-001, ST-EXPORT-001..003, ST-WORK-001, ST-MAIL-001; P7-9 |
| TR/AR/EN, RTL and responsive behavior | All screen families | AX-001..015; responsive pattern contract | Native-language, screen-reader, zoom, visual and print evidence; P4-9; DEC-031 |
