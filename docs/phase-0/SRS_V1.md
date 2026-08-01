# Software Requirements Specification - Version 1

## 1. Document control

- Project: Medar Patient Experience Platform
- Document: Software Requirements Specification (SRS) Version 1
- Version: 1.0
- Date: 2026-08-01
- Status: Approved requirements baseline
- Primary architecture source: `docs/source/Technical_Architecture_Implementation_Plan.docx`, Version 1.0
- Decision packet: `docs/phase-0/OWNER_DECISION_PACKET.md`
- Acceptance criteria: `docs/phase-0/ACCEPTANCE_CRITERIA.md`
- Traceability: `docs/TRACEABILITY_MATRIX.md`

This SRS consolidates source requirements and project-owner decisions dated 2026-08-01. DEC-001 approves it as the Version 1 requirements baseline. It clears system design but does not finalize production-only legal, privacy, retention, deployment, identity-operations, or pilot policy. Remaining production/pilot gates use their canonical decision IDs.

## 2. Purpose

The platform SHALL collect multilingual patient satisfaction feedback through location-specific QR sources, preserve the exact survey version answered, provide permission- and scope-controlled staff workflows, create follow-up cases from low ratings, and support operational and management reporting.

## 3. Scope

### 3.1 Version 1 system boundary

- `FR-SCOPE-001` The system SHALL use a Modular Monolith architecture and SHALL NOT use Microservices in Version 1.
- `FR-SCOPE-002` The repository SHALL be a pnpm monorepo with explicit frontend, API, Worker, and persistence boundaries.
- `FR-SCOPE-003` The frontend SHALL use Next.js with TypeScript for the patient experience and the shared staff dashboard.
- `FR-SCOPE-004` The backend SHALL use a standalone modular NestJS API with TypeScript.
- `FR-SCOPE-005` Scheduled reports, notifications, and asynchronous work SHALL execute through a separate Worker.
- `FR-SCOPE-006` PostgreSQL SHALL be the primary database and Prisma SHALL manage schema, migrations, and database access.
- `FR-SCOPE-007` Microsoft Azure SHALL be the production hosting target described by the primary architecture source.
- `FR-SCOPE-008` Development, Staging, and Production SHALL use separate databases.

### 3.2 Product interfaces

- `FR-UI-001` The system SHALL provide a public mobile-first patient survey interface.
- `FR-UI-002` The system SHALL provide one shared staff dashboard application with permission-dependent navigation and data.
- `FR-UI-003` The system SHALL NOT implement separate Admin, Department Manager, and Senior Management dashboard applications.

## 4. Definitions and terminology

- **Survey response:** one accepted patient submission linked to the exact survey version and QR source context displayed to the patient.
- **Low-rating response:** a survey response containing at least one rating of 3 or below. This term describes a trigger condition, not a legal or formal complaint classification.
- **Follow-up case:** the operational service-recovery record automatically created for a low-rating response. It has its own case number, priority, lifecycle, assignment, notes, and immutable activity history.
- **Complaint:** a separate governed classification; a low-rating response or follow-up case is not automatically a formal complaint.
- **Contact request:** the patient's optional request to be contacted, together with the approved consent evidence and an encrypted phone number when supplied.
- **Internal note:** staff-authored case content visible only to authorized staff; it is not patient-facing and every addition or change SHALL be represented in case activity history.
- **QR source:** a managed public entry point identified by an opaque code and associated with a survey and organizational/physical context. The public code does not expose that internal context.
- **Survey template:** the editable logical survey definition from which immutable versions are created.
- **Survey version:** an immutable published snapshot of survey structure, questions, translations, validation rules, and patient-facing messages.
- **Department:** the primary organizational data-scope boundary to which staff may be assigned.
- **Unit:** an organizational subdivision associated with a department.
- **Floor:** an explicitly modeled physical level used for source context and reporting; it does not independently grant access to every department operating there.
- **Location:** a physical survey-source point or area associated with the applicable department, unit, and floor context.
- **Doctor evaluation:** Version 1 feedback about the doctor-service experience at an authorized department, unit, or location; it SHALL NOT identify or evaluate a named physician.
- **Senior Management:** a shared-dashboard navigation/capability grouping for authorized senior roles; it is not a separate canonical RBAC role.

## 5. Actors and user roles

- `FR-ACTOR-001` A patient respondent SHALL be a public actor and SHALL NOT be required to create an account or sign in.
- `FR-ACTOR-002` Canonical staff roles SHALL be `SUPER_ADMIN`, `GENERAL_MANAGER`, `CHIEF_MEDICAL_OFFICER`, `DEPARTMENT_MANAGER`, and `QUALITY_PATIENT_EXPERIENCE`.
- `FR-ACTOR-003` `SUPER_ADMIN` SHALL be the canonical role name for the source's Admin/system-administrator role.
- `FR-ACTOR-004` `SUPER_ADMIN` SHALL have unrestricted system-management access for departments, units, floors, locations, surveys, questions, translations, survey versions, QR sources, users, roles, permissions, audit logs, reports, and system settings.
- `FR-ACTOR-005` `GENERAL_MANAGER` SHALL have read-only access to authorized global departments, KPIs, comparisons, doctor evaluations, cases, daily/monthly reports, and report export/print; it SHALL NOT change system structure.
- `FR-ACTOR-006` `CHIEF_MEDICAL_OFFICER` SHALL have authorized access to doctor evaluations and medical-service comparisons and SHALL NOT access system settings or data outside assigned scope.
- `FR-ACTOR-007` `DEPARTMENT_MANAGER` SHALL read responses and cases, print/export authorized information, and add internal case notes only within explicitly assigned departments.
- `FR-ACTOR-008` `QUALITY_PATIENT_EXPERIENCE` SHALL follow authorized non-doctor cases, receive the authorized daily report, track resolution time, add notes, and change follow-up status within approved scope.
- `FR-ACTOR-009` Only `SUPER_ADMIN`, `GENERAL_MANAGER`, and `CHIEF_MEDICAL_OFFICER` SHALL receive `doctor_response.read` by default.
- `FR-ACTOR-010` `DEPARTMENT_MANAGER` and `QUALITY_PATIENT_EXPERIENCE` SHALL NOT receive doctor-evaluation-detail access.
- `FR-ACTOR-011` Default grants, case commands, hybrid scope inheritance, multiple effective-dated assignments, explicit-deny precedence, doctor-data eligibility, expiry, and immediate logical revocation SHALL follow `AUTHORIZATION_MODEL_V1.md` and `RBAC_MATRIX.md`.

## 6. Functional requirements

### 6.1 Organization management

- `FR-ORG-001` The system SHALL manage departments, units, floors, and locations.
- `FR-ORG-002` The API SHALL preserve explicit relationships needed to resolve the department, unit, floor, and location of a QR source.
- `FR-ORG-003` Organization-structure commands SHALL require granular backend permissions and SHALL generate audit events.
- `FR-ORG-004` Department assignments MAY inherit units and QR sources explicitly belonging to the department; floors and locations SHALL be explicit and SHALL NOT independently grant every department operating there.
- `FR-ORG-005` Every accepted response SHALL capture its resolved department, unit, floor, location, and QR-source context, and later organization changes SHALL NOT rewrite that historical context.

### 6.2 Survey management

- `FR-SURVEY-001` Only `SUPER_ADMIN` SHALL manage survey templates, questions, translations, and survey versions in Version 1.
- `FR-SURVEY-002` A survey template SHALL define its name, category, supported languages, ordered questions, answer types, required flags, low-rating rule, reason-length constraints, and thank-you message.
- `FR-SURVEY-003` Initial patient answer types SHALL include star/numeric rating, free text, and versioned single choice.
- `FR-SURVEY-004` Survey categories SHALL include doctors, nursing, department, and service.
- `FR-SURVEY-005` Patient-facing survey content and validation messages SHALL be managed content and SHALL NOT be hard-coded.
- `FR-SURVEY-006` Each template SHALL have at most one editable draft and one active published version; publication is immediate and prospective, published versions are immutable, rollback publishes a new version based on an earlier version, and withdrawal disables future use without altering prior responses.

### 6.3 Responses

- `FR-RESP-001` The API SHALL accept a survey response only for a resolvable active QR source and an active published survey version.
- `FR-RESP-002` Every accepted response SHALL reference the exact immutable survey version displayed to the patient.
- `FR-RESP-003` Every accepted response SHALL preserve the resolved QR-source context required for historical reporting.
- `FR-RESP-004` A response SHALL store answers according to the published question definitions and SHALL reject unknown, missing required, malformed, or out-of-range answers.
- `FR-RESP-005` Response acceptance and automatic case creation SHALL be atomic.
- `FR-RESP-006` The business transaction that produces an integration event SHALL atomically write the corresponding integration-outbox record.

## 7. Survey lifecycle

- `FR-SURVEY-LC-001` A survey template SHALL be edited through a draft version.
- `FR-SURVEY-LC-002` Publishing SHALL create an immutable survey version.
- `FR-SURVEY-LC-003` Editing a published survey SHALL create or update a draft and SHALL NOT mutate the published version.
- `FR-SURVEY-LC-004` Historical responses SHALL remain linked to the exact published version answered.
- `FR-SURVEY-LC-005` Publishing, withdrawal, and other lifecycle changes SHALL require `survey.publish` or the applicable granular permission and SHALL generate audit events.
- `FR-SURVEY-LC-006` Publication evidence SHALL include publisher user ID, UTC publication time, source version when applicable, version number, content hash, optional publication note, audit event, and correlation ID.
- `FR-SURVEY-LC-007` Publication SHALL enforce the approved translation-completeness and approval rule for Turkish, Arabic, and English. `[DECISION REQUIRED: DEC-031]`

## 8. QR-source lifecycle

- `FR-QR-001` A QR source SHALL use an opaque public code.
- `FR-QR-002` A QR URL or payload SHALL NOT contain department names, patient names, internal identifiers, location details, or other sensitive/internal information.
- `FR-QR-003` The API SHALL resolve the opaque code server-side to the authorized survey and source context.
- `FR-QR-004` One survey template SHALL support multiple QR sources.
- `FR-QR-005` Every QR source SHALL identify department, unit, floor, and physical location where applicable.
- `FR-QR-006` Nursing SHALL support one survey template with multiple location-specific QR sources.
- `FR-QR-007` Doctor-service surveys SHALL support one template with multiple location-specific QR sources when source-level analysis is required.
- `FR-QR-008` `SUPER_ADMIN` SHALL be able to create, activate, deactivate, rotate, and relink QR sources subject to the approved lifecycle.
- `FR-QR-009` Deactivation, rotation, and relinking SHALL be prospective and SHALL NOT alter historical response context.
- `FR-QR-010` QR assignments SHALL be effective-dated; only `SUPER_ADMIN` may create, relink, deactivate, or rotate a QR source; relinking affects future submissions only; invalid, expired, rotated, or deactivated codes SHALL return a generic localized unavailable message without revealing internal identifiers or department existence; every lifecycle action SHALL be audited.
- `FR-QR-011` Public-code rotation SHALL occur for loss/compromise, unauthorized copying or suspicious misuse, a move to a materially different department/unit/floor/location, or another unsafe-code determination; a minor display-name correction does not require rotation.
- `FR-QR-012` QR entropy, collision handling, and production abuse parameters remain `[DECISION REQUIRED: DEC-025]`.

## 9. Patient workflow

- `FR-PATIENT-001` The patient SHALL scan a QR code, select Turkish, Arabic, or English, answer the survey, optionally request contact, and submit without signing in.
- `FR-PATIENT-002` Automatic browser-language detection SHALL NOT be required in Version 1.
- `FR-PATIENT-003` The interface SHALL display the active published survey resolved from the QR source.
- `FR-PATIENT-004` The interface SHALL provide accessible client-side validation for usability.
- `FR-PATIENT-005` The API SHALL independently validate every submission and SHALL reject invalid requests even when client validation is bypassed.
- `FR-PATIENT-006` A successful submission SHALL display localized thank-you content.
- `FR-PATIENT-007` Patient-facing pages SHALL NOT expose sensitive information in URLs, diagnostics, or error messages.
- `FR-PATIENT-008` The patient MAY request contact through an unchecked-by-default explicit control; phone collection occurs only after that request and only for follow-up about the submitted feedback and related case.

## 10. Negative-rating workflow

- `FR-LOW-001` A low rating SHALL be any rating less than or equal to 3.
- `FR-LOW-002` If any rating answer is less than or equal to 3, the interface SHALL show a reason field and SHALL make it mandatory.
- `FR-LOW-003` The API SHALL reject a low-rating response when its reason is missing or shorter than the configured minimum.
- `FR-LOW-004` Client and backend validation SHALL enforce equivalent low-rating rules.
- `FR-LOW-005` A required reason SHALL pass both configurable defaults of at least 4 Unicode-aware locale-segmented words and at least 20 normalized characters, with a configurable maximum of 1000 characters. Validation SHALL apply NFC normalization, trim surrounding whitespace, and collapse repeated internal whitespace for counting while preserving the safely submitted original text. Backend validation is authoritative.
- `FR-LOW-006` Every accepted low-rating response SHALL create a follow-up case.
- `FR-LOW-007` Case priority SHALL map rating 3 to `MEDIUM`, rating 2 to `HIGH`, and rating 1 to `CRITICAL`.
- `FR-LOW-008` One qualifying response SHALL create one case; its lowest rating determines priority and the case SHALL retain references to all triggering rating answers.
- `FR-LOW-009` When a rating is at or below 3, the survey SHALL also present a translated, versioned single-choice dissatisfaction-reason question, separate from and additional to the mandatory free-text reason, with an `Other` option.

## 11. Follow-up case workflow

- `FR-CASE-001` A follow-up case SHALL have a unique case number.
- `FR-CASE-002` A follow-up case SHALL reference its originating response and preserve department, unit, floor, QR location, ratings, patient comment, contact-request state, encrypted phone number when supplied, assigned employee, internal notes, status, priority, submission date, and lifecycle dates.
- `FR-CASE-003` A follow-up case SHALL preserve immutable activity history for creation, assignment, notes, contact, status transitions, resolution, closure, reopening, and other approved actions.
- `FR-CASE-004` Case activity SHALL append a new record and SHALL NOT erase prior activity during normal case management.
- `FR-CASE-005` An accepted low-rating response SHALL create exactly one case in the same business transaction and SHALL not unnecessarily duplicate patient comments or contact data.
- `FR-CASE-006` Case statuses and transitions SHALL follow `CASE_LIFECYCLE_V1.md`: `NEW`, `IN_REVIEW`, `CONTACT_PENDING`, `CONTACTED`, `RESOLVED`, `CLOSED`, and `REOPENED`.
- `FR-CASE-007` The system SHALL NOT automatically label a low-rating response or follow-up case a complaint; complaint classification is a separately authorized, scoped, audited action.
- `FR-CASE-008` Case commands SHALL require the applicable granular backend permission and authorized scope under `AUTHORIZATION_MODEL_V1.md`.
- `FR-CASE-009` A case-status change SHALL generate both case activity and the required security/administrative audit event without duplicating sensitive content.
- `FR-CASE-010` Closing SHALL require an authorized user and resolution summary; reopening SHALL require an authorized user and mandatory reason; assignment SHALL be a case property/activity event, not a status.

## 12. Reporting and analytics requirements

- `FR-REPORT-001` The system SHALL provide daily and monthly reporting.
- `FR-REPORT-002` Daily reporting SHALL include response count, average rating, star distribution, low-rating case count, open versus closed cases, location/floor analysis, and the question with the lowest average rating.
- `FR-REPORT-003` Monthly reporting SHALL include monthly trend, department comparison, location/floor comparison, 4-5 percentage, 1-3 percentage, average case resolution time, cases by priority, common dissatisfaction reasons, and comparison with the previous month.
- `FR-REPORT-004` Authorized senior-management views SHALL include overall satisfaction score, top-box rate, low-rating rate, open cases, closure rate, average resolution time, department comparison, weekly/monthly trends, and a department/floor heatmap.
- `FR-REPORT-005` Every metric SHALL use `METRIC_DICTIONARY_V1.md`, including UTC storage, Europe/Istanbul calendar boundaries, authorization-first aggregation, full-precision calculation, and two-decimal display rounding.
- `FR-REPORT-006` Common dissatisfaction reasons SHALL count the patient-selected versioned reason codes stored with the response and case; Admin owns the translated taxonomy, and no AI analysis or silent staff rewriting is allowed.
- `FR-REPORT-007` The system SHALL NOT present a true patient participation/response rate until a reliable eligible-visit denominator is available through a future integration.
- `FR-REPORT-008` Authorized users SHALL be able to print and export reports and authorized information as granted by backend permissions.
- `FR-REPORT-009` Excel and PDF export SHALL be supported.
- `FR-REPORT-010` Large exports SHALL require step-up authentication and approved generation, expiry, and download controls. `[DECISION REQUIRED: DEC-020]`
- `FR-REPORT-011` Report snapshots SHALL follow the approved immutability, regeneration, format, storage, expiry, and retention policy. `[DECISION REQUIRED: DEC-030]`

### 12.1 Notifications and scheduled delivery

- `FR-NOTIFY-001` A newly created low-rating case SHALL appear through an in-dashboard indicator for authorized staff.
- `FR-NOTIFY-002` The system SHALL NOT send an immediate email for every individual response.
- `FR-NOTIFY-003` Low-rating cases SHALL be summarized in an end-of-day report.
- `FR-NOTIFY-004` Quality/Patient Experience SHALL receive the authorized daily report.
- `FR-NOTIFY-005` Report emails SHALL contain no phone number or other patient detail and SHALL link to the secure dashboard.
- `FR-NOTIFY-006` Exact recipients, scope, cutoff, time zone, email service, and sender SHALL follow `[DECISION REQUIRED: DEC-018]`.
- `FR-NOTIFY-007` Scheduled report and notification jobs SHALL use the approved retry, idempotency, missed-run recovery, alerting, and escalation policy. `[DECISION REQUIRED: DEC-019]`

## 13. Authentication and authorization requirements

- `SEC-AUTH-001` Patients SHALL NOT authenticate.
- `SEC-AUTH-002` Production staff authentication SHALL use Microsoft Entra ID, organizational SSO, and secure application sessions; the platform SHALL NOT store staff passwords.
- `SEC-AUTH-003` Staff identity SHALL use the configured Entra tenant ID plus immutable Entra object ID as the external key; first approved sign-in SHALL create or link an internal user through JIT provisioning.
- `SEC-AUTH-004` The backend SHALL enforce RBAC and data-scope/row-level authorization for every protected command and query.
- `SEC-AUTH-005` Hidden controls, routes, navigation, or client state SHALL NOT be treated as authorization.
- `SEC-AUTH-006` Unauthorized requests SHALL be rejected safely and SHALL create an audit event without sensitive payloads.
- `SEC-AUTH-007` The policy layer SHALL use the stable granular permissions in `RBAC_MATRIX.md` and default-deny every ungranted capability.
- `SEC-AUTH-008` Scope evaluation SHALL be the intersection of permission, active assignment, authorized department/unit/location scope, doctor-data eligibility when applicable, and no explicit deny.
- `SEC-AUTH-009` Users MAY hold multiple effective-dated role/scope assignments; scoped grants combine, explicit deny overrides, expiry/revocation removes access, and authorization is recalculated server-side.
- `SEC-AUTH-010` Re-authentication or step-up authentication SHALL be required for permission changes, `SUPER_ADMIN` grants, large exports, phone decryption, retention changes, and deletion/deactivation of a major department.
- `SEC-AUTH-011` Production Conditional Access, MFA, session lifetime, revocation, privileged activation, and break-glass policy SHALL follow `[DECISION REQUIRED: DEC-017]`.
- `SEC-AUTH-012` Internal disablement SHALL take effect immediately; provisioning, linking, disabling, and reactivation SHALL be audited. Development and Staging SHALL use separate Entra application registrations and approved test accounts.

## 14. Privacy and security requirements

- `SEC-DATA-001` All external inputs, including DTOs, query parameters, headers, files, QR codes, cookies, and integration messages, SHALL be validated on the server.
- `SEC-DATA-002` The system SHALL use HTTPS, HSTS, encryption in transit, encryption at rest, secure cookies, CSP, CSRF defenses, restricted CORS, request limits, rate limiting, safe errors, and defenses against XSS, SQL injection, and broken access control.
- `SEC-DATA-003` The database SHALL NOT be exposed to the public internet.
- `SEC-DATA-004` Phone numbers SHALL NOT be stored in plaintext.
- `SEC-DATA-005` Phone numbers SHALL be encrypted at the application level with keys protected outside the codebase and production environment files.
- `SEC-DATA-006` Production key access SHALL use Azure Key Vault and Managed Identity under the approved cryptographic design. `[DECISION REQUIRED: DEC-023]`
- `SEC-DATA-007` List views SHALL display phone numbers only in masked form.
- `SEC-DATA-008` Phone decryption SHALL require `phone.decrypt`, authorized scope, step-up authentication, and an audit event.
- `SEC-DATA-009` Contact evidence SHALL include request value, timestamp, locale, notice version, survey version, and allowed purpose. Valid phone numbers SHALL be normalized to E.164 before authenticated application encryption. Withdrawal disables future contact use and creates an immutable event.
- `SEC-DATA-010` Logical privacy records and the synthetic-data-only restriction SHALL follow `PRIVACY_LOGICAL_BASELINE.md`; formal hospital privacy/legal validation remains required before production use.
- `SEC-DATA-011` Retention, anonymization/deletion, archival, legal hold, backup treatment, and purge evidence SHALL follow `[DECISION REQUIRED: DEC-021]`.
- `SEC-DATA-012` “Permanently linked” and immutable activity SHALL mean referential/historical integrity and SHALL NOT by themselves authorize indefinite retention of identifiable data.
- `SEC-DATA-013` Logs SHALL NOT contain phone numbers, authentication or idempotency tokens, session identifiers, patient free text, or other sensitive patient data.
- `SEC-DATA-014` Public-survey abuse controls MAY combine IP and QR-source rate limits, temporary anonymous cookies, idempotency, duplicate detection, minimum completion time, and suspicion-triggered CAPTCHA as approved under `[DECISION REQUIRED: DEC-025]`.
- `SEC-DATA-015` Abuse prevention SHALL NOT use aggressive device fingerprinting.
- `SEC-DATA-016` Patient data, department details, internal identifiers, and sensitive information SHALL NOT appear in QR payloads or public URLs.

## 15. Audit requirements

- `SEC-AUDIT-001` The system SHALL create audit events for sign-in, failed or unauthorized access, authorization changes, survey/question changes, survey publication, QR lifecycle changes, phone decryption, report export, retention changes, and case status changes.
- `SEC-AUDIT-002` Protected operations SHALL transactionally append the structured event and outbox record defined in `AUDIT_EVENT_CONTRACT_V1.md`; application APIs SHALL NOT update or delete audit rows.
- `SEC-AUDIT-003` Audit events SHALL record safe identifiers and metadata and SHALL NOT duplicate sensitive patient content.
- `SEC-AUDIT-004` Case activity, security/administrative audit events, and technical logs SHALL be distinct concepts with deliberate cross-reference through safe correlation identifiers.
- `SEC-AUDIT-005` Audit access SHALL require `audit.read` and authorized global scope.
- `SEC-AUDIT-006` Audit retention, tamper protection, clock source, review cadence, alerting, and export SHALL be approved before production under DEC-021 and DEC-024.

## 16. Internationalization and accessibility

- `NFR-I18N-001` The patient experience SHALL support Turkish, Arabic, and English from the beginning.
- `NFR-I18N-002` The patient SHALL explicitly select a language in Version 1.
- `NFR-I18N-003` Automatic browser-language detection SHALL be deferred until after Version 1.
- `NFR-I18N-004` Arabic content and layout SHALL support right-to-left behavior.
- `NFR-I18N-005` Patient-facing content, validation messages, survey text, notices, and thank-you messages SHALL be translatable managed content.
- `NFR-I18N-006` Publication and production release SHALL satisfy the approved language-approval, fallback, completeness, and RTL quality gates. `[DECISION REQUIRED: DEC-031]`
- `NFR-ACCESS-001` Patient and staff interfaces SHALL use semantic accessible components with keyboard support, visible focus, appropriate labels, and screen-reader-compatible status and error handling.
- `NFR-ACCESS-002` Client validation SHALL announce errors accessibly and SHALL preserve entered responses when correction is possible.
- `NFR-ACCESS-003` Printable and exported content SHALL follow approved multilingual and RTL presentation rules. `[DECISION REQUIRED: DEC-031]`

## 17. Performance and availability expectations

- `NFR-PERF-001` The normal patient survey workflow SHALL be designed so a patient can usually complete it in approximately one minute.
- `NFR-PERF-002` The patient interface SHALL be mobile-first, polished, fast, and optimized for QR-based smartphone access.
- `NFR-PERF-003` API request and comment sizes SHALL be bounded by configuration and SHALL fail safely when exceeded.
- `NFR-PERF-004` Scheduled reports and exports MAY execute asynchronously through the Worker when size or reliability requires it.
- `NFR-AVAIL-001` The production service SHALL meet the approved availability objective, RPO, RTO, backup, restore-test, and disaster-recovery policy. `[DECISION REQUIRED: DEC-028]`
- `NFR-AVAIL-002` Failed jobs and report deliveries SHALL be observable and recoverable according to `[DECISION REQUIRED: DEC-019]`.
- `NFR-OPS-001` Production alerts, incidents, deployment approval, migrations, rollback, and support SHALL have named owners before launch. `[DECISION REQUIRED: DEC-029]`

## 18. Integration-readiness requirements

- `FR-INT-001` HIS integration SHALL remain outside Version 1.
- `FR-INT-002` Core transactions SHALL NOT directly call or depend on an external hospital system.
- `FR-INT-003` Future external integrations SHALL use explicit versioned contracts.
- `FR-INT-004` An integration-outbox record SHALL be written atomically with the business transaction that produces the event.
- `FR-INT-005` Future connectors MAY consume outbox events without changing core domain ownership.
- `FR-INT-006` Integration payloads SHALL be minimized, versioned, validated, idempotent, and authorized before any future connector is approved.

## 19. Version 1 exclusions

- `FR-EXCL-001` Version 1 SHALL NOT implement HIS integration.
- `FR-EXCL-002` Version 1 SHALL NOT implement Power BI.
- `FR-EXCL-003` Version 1 SHALL NOT implement SMS or WhatsApp messaging.
- `FR-EXCL-004` Version 1 SHALL NOT implement a per-visit QR/token workflow.
- `FR-EXCL-005` Version 1 SHALL NOT implement native mobile applications.
- `FR-EXCL-006` Version 1 SHALL NOT implement AI-based comment analysis.
- `FR-EXCL-007` Version 1 SHALL NOT implement named-physician evaluation.
- `FR-EXCL-008` Version 1 SHALL NOT allow Department Managers to edit survey questions.
- `FR-EXCL-009` Version 1 SHALL NOT calculate true patient participation/response rate.
- `FR-EXCL-010` Version 1 SHALL NOT use Microservices.
- `FR-EXCL-011` A deferred feature SHALL require a dated scope decision and SHALL require an approved ADR when it changes architecture, technology, data ownership, deployment topology, or security model.
- `FR-EXCL-012` Version 1 SHALL NOT require automatic browser-language detection.

## 20. Acceptance criteria references

The detailed executable acceptance baseline remains in `docs/phase-0/ACCEPTANCE_CRITERIA.md`. At minimum:

- Architecture criteria SHALL trace to `FR-SCOPE-*` and `FR-UI-*`.
- Survey publication and QR criteria SHALL trace to `FR-SURVEY-*`, `FR-SURVEY-LC-*`, and `FR-QR-*`.
- Patient-submission criteria SHALL trace to `FR-PATIENT-*`, `FR-RESP-*`, and `FR-LOW-*`.
- Case criteria SHALL trace to `FR-CASE-*`.
- Authorization and privacy criteria SHALL trace to `SEC-AUTH-*`, `SEC-DATA-*`, and `SEC-AUDIT-*`.
- Reporting criteria SHALL trace to `FR-REPORT-*` and `FR-NOTIFY-*`.
- Internationalization, accessibility, performance, availability, and operations criteria SHALL trace to `NFR-*`.
- Integration and exclusion conformance SHALL trace to `FR-INT-*` and `FR-EXCL-*`.

No criterion containing an unresolved decision SHALL be treated as approved or passing until the referenced decision is recorded.

## 21. Remaining decisions

### 21.1 Required before production or pilot

`DEC-017`, `DEC-018`, `DEC-019`, `DEC-020`, `DEC-021`, `DEC-023`, `DEC-025`, `DEC-026`, `DEC-027`, `DEC-028`, `DEC-029`, `DEC-030`, `DEC-031`, and `DEC-032`.

### 21.2 Resolved or deferred

- Resolved by project owner: `DEC-001` through `DEC-016` except production DEC-017, plus `DEC-022` and `DEC-024`.
- Deferred post-Version 1: `DEC-033`.

The production/pilot gate details and scope boundary are maintained in `docs/phase-0/OWNER_DECISION_PACKET.md` and `docs/OPEN_QUESTIONS.md`.
