# Phase 1 Acceptance Checklist

## Gate semantics

An item is checked only with reviewable evidence. Phase 1A approval does not approve Phase 1B/1C or production. Any item dependent on an open decision remains not passable until that decision is recorded.

## Phase 1A - system design foundations

### Governance and scope

- [x] All eleven required Phase 1A artifacts exist and identify authority/precedence.
- [x] No approved Phase 0 decision is reopened or weakened.
- [x] Recommendations and `[DECISION REQUIRED]` items are explicit.
- [x] No Version 1 exclusion, Microservice, framework scaffold, application code, schema, migration, dependency, deployment, or CI/CD artifact was added.
- [x] Phase 1A was completed without prematurely marking Phase 1 approved.

### Context and trust

- [x] Context, container, and trust-boundary diagrams distinguish public patient, authenticated staff, internal application, private data, external identity/email/telemetry, and future integration traffic.
- [x] Web, API, Worker, PostgreSQL, Key Vault, Blob Storage, email, and telemetry responsibilities are explicit.
- [x] HIS, Teams, Power BI, SMS/WhatsApp, and visit tokens are visibly outside Version 1.

### Domain and persistence

- [x] Every Version 1 domain concept listed in the task has a purpose and owner.
- [x] Aggregate boundaries, identifiers, lifecycle, relationships, sensitivity, audit, and SRS references are documented.
- [x] Every proposed logical table has keys, fields/nullability, uniqueness/checks, immutability/effective dates, disposition, classification, query/index guidance, audit, and requirements.
- [x] ERD supports immutable published versions and exact response-version linkage.
- [x] ERD supports effective-dated QR assignments/rotations and immutable submission-time organization/source context.
- [x] ERD supports multiple effective-dated role/scope assignments, expiry/revocation, explicit deny, and independent doctor eligibility.
- [x] ERD separates contact consent evidence from encrypted phone storage and contains no plaintext phone column.
- [x] ERD distinguishes accepted, rejected-attempt, test, and synthetic data for metrics.
- [x] ERD enforces at most one case per response, lowest-trigger priority, and links all triggering answers.
- [x] ERD separates CaseActivity, AuditEvent, technical telemetry, integration outbox, and audit outbox.
- [x] ERD includes transactional outboxes and immutable event meaning with separate delivery state.
- [x] JSON is absent from normalized authorization/reporting/lifecycle relationships and limited to schema-allowlisted safe event metadata.

### Modules and APIs

- [x] Every required logical module has responsibility, owned concepts/data, commands, queries, events, dependencies/prohibitions, authorization/audit, transaction, and extraction notes.
- [x] No circular command dependency or cross-module table read exists.
- [x] PublicSurvey reuses published rules and Responses validation rather than bypassing domain validation.
- [x] Authorization is centralized and narrow, and reports consume only approved metric definitions after scope filtering.
- [x] Every required public, administrative, response/case, reporting, Worker, and future operation is represented.
- [x] Every protected operation has permission, scope, validation, idempotency, audit, rate class, errors, requirements, and owner.
- [x] No public route/error leaks internal identifiers, context existence, or sensitive diagnostics.
- [x] Canonical errors are stable, localized where patient-facing, and privacy-safe.
- [x] Client and server validation responsibilities are explicit and server validation is authoritative.

### Integration, classification, and traceability

- [x] Every Version 1 event has producer, trigger, safe payload, prohibited payload, consumers, transaction, and requirements.
- [x] Retry, terminal failure, idempotent consumer, correlation, versioning, and compatibility are defined without inventing DEC-019 values.
- [x] Every required data item is classified with access, logging/export, encryption/masking, environment/synthetic, retention placeholder, and production gates.
- [x] Every SRS requirement is mapped exactly once; no duplicate or omitted ID exists.
- [x] Planned test categories include unit, database/integration, authorization/security, E2E, accessibility/i18n, performance, recovery, and conformance as applicable.
- [x] Genuine open design questions are classified and do not falsely close production gates.

## Phase 1B - detailed security and workflow design

- [x] All 105 required workflows exist and workflow IDs are unique.
- [x] Every workflow defines or inherits explicit actors/modules, preconditions/trust, validation, authentication/authorization/scope, transaction, failure/rollback/retry, idempotency, audit/events, safe UX, classification, requirements, threats, and tests.
- [x] QR resolution/lifecycle, survey publication, atomic response/case, case transitions, phone access, reporting/Worker, and audit/outbox sequences are documented.
- [x] All threat IDs are unique and the register covers assets, actors, prerequisites/paths, likelihood/impact/risk, preventive/detective/recovery controls, residual risk, owners, workflows, verification/tests, and production gates.
- [x] Every CRITICAL threat has preventive, detective, and recovery controls plus planned verification.
- [x] Identity authorization order is explicit; explicit deny precedes the final grant, scope is intersected, and doctor eligibility is independently enforced.
- [x] Session/JIT/tenant/cookie/CSRF/revocation/step-up/non-production identity boundaries are defined without closing DEC-017.
- [x] Public abuse controls combine signals, never rely solely on IP, avoid aggressive fingerprinting, and use suspicious-only accessible CAPTCHA escalation.
- [x] Phone envelope encryption/decryption, Key Vault/Managed Identity, temporary plaintext, rotation/re-encryption, cache/log/environment boundaries are defined without closing DEC-023.
- [x] Every sensitive workflow has audit behavior and audit/telemetry payload prohibitions exclude comments and phone values.
- [x] AuditEvent, CaseActivity, TechnicalTelemetry, SecurityAlert, IntegrationOutboxEvent, and AuditOutboxEvent remain separate.
- [x] Background jobs use unique run identities, leases, idempotent stages, immutable snapshots, retry/terminal states, and Worker restart recovery without setting DEC-018/019/020/030 values.
- [x] FS-001 through FS-040 are unique and define transaction, safe UX, retry/idempotency, audit/telemetry/alert, recovery, consistency, and tests.
- [x] Security tests map requirements, threats, workflows, modules, categories, phases, and evidence status; no tests are falsely reported implemented.
- [x] No production-only decision is falsely closed and no deferred feature enters Version 1.
- [x] Phase 1B was correctly held incomplete until Phase 1C and final owner approval; both later gates are now satisfied.

## Phase 1C - interface and validation design

- [x] All seventeen required Phase 1C files exist.
- [x] Forty-five required patient screens/states have unique IDs and cover the complete public flow.
- [x] Every staff wireframe has a unique ID; Super Admin, Department Manager, General Manager/Senior Management, CMO and QPE views are documented.
- [x] One shared staff-dashboard IA/navigation model is preserved; hidden navigation is explicitly not authorization.
- [x] Every role view applies permission, assignment, scope, explicit deny and doctor eligibility where applicable.
- [x] Doctor-evaluation details remain restricted to eligible SA/GM/CMO; DM/QPE and named-physician evaluation remain excluded.
- [x] The project-owner-approved hybrid patient flow supports the approximately one-minute target, inline conditional requirements, accessibility, RTL, slow-network and error-recovery needs.
- [x] Any rating <=3 immediately reveals the structured reason and mandatory free-text explanation; the explanation is never hidden while required.
- [x] Turkish, Arabic and English have functional parity; Arabic RTL, mixed direction and screen-reader order are explicit.
- [x] WCAG 2.2 AA is the design target with objective AX-001 through AX-015 checks.
- [x] Star ratings have keyboard, visible-focus, group/choice naming and selected-value announcement rules.
- [x] Public errors are localized/privacy-safe and invalid QR lifecycle reasons remain indistinguishable.
- [x] Sensitive data is masked by default; phone decryption has eligible permission, scope, purpose, step-up, temporary-display and audit states.
- [x] Print/export layouts repeat scope/filters/snapshot/confidentiality and preserve masking.
- [x] Standard reports, prints and exports always exclude plaintext, masked and encrypted phone values.
- [x] Default, loading, empty, no-results, error, forbidden, conflict, stale, expired, offline, retry, partial and terminal states are defined.
- [x] All forty-three state IDs are unique.
- [x] UX requirement, workflow and threat references resolve to governed sources.
- [x] UX traceability covers patient, dashboard, authorization, accessibility, localization, reporting/export, sensitive data, case, survey and QR interactions.
- [x] No production-only decision is falsely closed; DEC-017 through DEC-021, DEC-023 and DEC-025 through DEC-032 remain open.
- [x] No deferred feature entered Version 1 and no approved Phase 0 decision was reopened.
- [x] No Phase 2 artifact, runtime directory, manifest, dependency, schema, migration, container, Azure or CI/CD resource was created.

## Final Phase 1 exit gate

- [x] Phase 1A, 1B, and 1C are approved by the project owner in `PHASE_1_OWNER_APPROVAL.md`.
- [x] All `BLOCKER_BEFORE_PHASE_2` questions are resolved in the decision log and reconciled across artifacts; none remains open.
- [x] Required external privacy/security/architecture review findings are recorded or assigned to explicit production/later gates.
- [x] Documentation checks, Mermaid structure, internal links, requirement/workflow/threat/decision references, Markdown tables, screen/state uniqueness, scope conformance, Git diff checks and source-DOCX hash verification pass.
- [x] `PROJECT_STATUS.md`, `CHANGELOG.md`, traceability and decision/open-question registers match the current facts; `ARCHITECTURE_AUDIT.md` required no change because no new architectural inconsistency or material risk was found.
- [x] The gate rule is preserved: Phase 2 scaffolding may begin only after project-owner approval; Phase 2 has not started and no unsafe production placeholder was introduced.
- [x] The authoritative SRS inventory is reconciled at 171 requirements across 23 families; design and UX matrices each cover all 171 with zero missing, extra or duplicate IDs.
- [x] DQ-013, DQ-014 and DQ-015 are resolved by DL-059 through DL-061; final visual assets remain non-blocking inputs rather than design blockers.
