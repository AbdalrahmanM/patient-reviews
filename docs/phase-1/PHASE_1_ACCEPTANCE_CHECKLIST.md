# Phase 1 Acceptance Checklist

## Gate semantics

An item is checked only with reviewable evidence. Phase 1A approval does not approve Phase 1B/1C or production. Any item dependent on an open decision remains not passable until that decision is recorded.

## Phase 1A - system design foundations

### Governance and scope

- [ ] All eleven required Phase 1A artifacts exist and identify authority/precedence.
- [ ] No approved Phase 0 decision is reopened or weakened.
- [ ] Recommendations and `[DECISION REQUIRED]` items are explicit.
- [ ] No Version 1 exclusion, Microservice, framework scaffold, application code, schema, migration, dependency, deployment, or CI/CD artifact was added.
- [ ] Phase status is “PHASE 1 IN PROGRESS - SYSTEM DESIGN FOUNDATIONS,” not complete.

### Context and trust

- [ ] Context, container, and trust-boundary diagrams distinguish public patient, authenticated staff, internal application, private data, external identity/email/telemetry, and future integration traffic.
- [ ] Web, API, Worker, PostgreSQL, Key Vault, Blob Storage, email, and telemetry responsibilities are explicit.
- [ ] HIS, Teams, Power BI, SMS/WhatsApp, and visit tokens are visibly outside Version 1.

### Domain and persistence

- [ ] Every Version 1 domain concept listed in the task has a purpose and owner.
- [ ] Aggregate boundaries, identifiers, lifecycle, relationships, sensitivity, audit, and SRS references are documented.
- [ ] Every proposed logical table has keys, fields/nullability, uniqueness/checks, immutability/effective dates, disposition, classification, query/index guidance, audit, and requirements.
- [ ] ERD supports immutable published versions and exact response-version linkage.
- [ ] ERD supports effective-dated QR assignments/rotations and immutable submission-time organization/source context.
- [ ] ERD supports multiple effective-dated role/scope assignments, expiry/revocation, explicit deny, and independent doctor eligibility.
- [ ] ERD separates contact consent evidence from encrypted phone storage and contains no plaintext phone column.
- [ ] ERD distinguishes accepted, rejected-attempt, test, and synthetic data for metrics.
- [ ] ERD enforces at most one case per response, lowest-trigger priority, and links all triggering answers.
- [ ] ERD separates CaseActivity, AuditEvent, technical telemetry, integration outbox, and audit outbox.
- [ ] ERD includes transactional outboxes and immutable event meaning with separate delivery state.
- [ ] JSON is absent from normalized authorization/reporting/lifecycle relationships and limited to schema-allowlisted safe event metadata.

### Modules and APIs

- [ ] Every required logical module has responsibility, owned concepts/data, commands, queries, events, dependencies/prohibitions, authorization/audit, transaction, and extraction notes.
- [ ] No circular command dependency or cross-module table read exists.
- [ ] PublicSurvey reuses published rules and Responses validation rather than bypassing domain validation.
- [ ] Authorization is centralized and narrow, and reports consume only approved metric definitions after scope filtering.
- [ ] Every required public, administrative, response/case, reporting, Worker, and future operation is represented.
- [ ] Every protected operation has permission, scope, validation, idempotency, audit, rate class, errors, requirements, and owner.
- [ ] No public route/error leaks internal identifiers, context existence, or sensitive diagnostics.
- [ ] Canonical errors are stable, localized where patient-facing, and privacy-safe.
- [ ] Client and server validation responsibilities are explicit and server validation is authoritative.

### Integration, classification, and traceability

- [ ] Every Version 1 event has producer, trigger, safe payload, prohibited payload, consumers, transaction, and requirements.
- [ ] Retry, terminal failure, idempotent consumer, correlation, versioning, and compatibility are defined without inventing DEC-019 values.
- [ ] Every required data item is classified with access, logging/export, encryption/masking, environment/synthetic, retention placeholder, and production gates.
- [ ] Every SRS requirement is mapped exactly once; no duplicate or omitted ID exists.
- [ ] Planned test categories include unit, database/integration, authorization/security, E2E, accessibility/i18n, performance, recovery, and conformance as applicable.
- [ ] Genuine open design questions are classified and do not falsely close production gates.

## Phase 1B - detailed security and workflow design

- [ ] The approved response-level mandatory free-text explanation and structured-reason rule is reflected consistently in domain, ERD, API, and planned tests while every triggering rating remains linked to the case.
- [ ] Detailed QR resolution, activation, relink, deactivation, rotation, and invalid-code sequence/state diagrams are approved.
- [ ] Detailed survey draft/publication/withdrawal/rollback state and sequence designs are approved.
- [ ] Response acceptance sequence proves idempotency, validation, encryption, case creation, audit, and outbox atomicity.
- [ ] Case command/state-transition sequences cover every allowed/denied transition and concurrent update.
- [ ] Identity/session design covers tenant validation, JIT linking, secure session, CSRF, revocation, step-up boundary, and separate non-production registrations without prematurely setting DEC-017 values.
- [ ] Threat model identifies assets, actors, entry points, trust boundaries, STRIDE/privacy threats, mitigations, residual risks, and owners.
- [ ] Cryptographic logical design is reviewable and production parameters remain gated by DEC-023.
- [ ] Export/artifact and job/outbox state machines distinguish logical design from DEC-019/020/030 production values.

## Phase 1C - interface and validation design

- [ ] Patient mobile-first wireframes cover QR unavailable, language choice, LTR/RTL survey, conditional low-rating fields, contact request, validation, submission, and completion.
- [ ] Shared staff-dashboard information architecture demonstrates permission-dependent navigation without separate dashboard applications.
- [ ] Admin, Department Manager, Quality/Patient Experience, General Manager, and CMO states show only authorized capabilities and explicitly do not rely on hiding controls.
- [ ] Response/case/report views show scope, doctor-detail, masked-phone, decrypt, export, and audit boundaries.
- [ ] Empty/loading/error/conflict/expired-session/rate-limit/step-up states are designed accessibly.
- [ ] Turkish, Arabic RTL, and English content/layout/print behavior is reviewed; DEC-031 remains the production approval gate.
- [ ] A design-token/component accessibility baseline covers semantic structure, keyboard, focus, labels, announcements, contrast, and mobile target sizes.
- [ ] Wireframes and flows trace back to SRS operations and planned E2E/accessibility tests.

## Final Phase 1 exit gate

- [ ] Phase 1A, 1B, and 1C are approved by the project owner.
- [ ] All `BLOCKER_BEFORE_PHASE_2` questions are resolved in the decision log and reconciled across artifacts.
- [ ] Required external privacy/security/architecture review findings are recorded or assigned to explicit later gates.
- [ ] Documentation checks, Mermaid parsing, internal links, requirement-ID coverage, Markdown structure, and Git diff checks pass.
- [ ] `PROJECT_STATUS.md`, `CHANGELOG.md`, traceability, decision/open-question registers, and architecture audit match the approved facts.
- [ ] Only then may Phase 2 scaffolding begin; production-only decisions may remain open only where the implementation plan explicitly defers them and no unsafe placeholder is introduced.
