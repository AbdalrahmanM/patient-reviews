# Project-Owner Decision Packet

## Document control

- Project: Medar Patient Experience Platform
- Phase: Phase 0 - Requirements Baseline and Project-Owner Decision Resolution
- Date: 2026-08-01
- Status: Draft for project-owner decisions
- Primary source: `docs/source/Technical_Architecture_Implementation_Plan.docx`, Version 1.0
- Related register: `docs/OPEN_QUESTIONS.md`
- Original open-question count: 33
- Canonical decisions derived from those questions after deduplication: 32
- Additional canonical decision from repeated Version 1 deferral markers: 1 (`DEC-033`)
- Total canonical decisions in this packet: 33

## Status definitions

- `RESOLVED_BY_SOURCE`: settled by the preserved primary source.
- `RESOLVED_BY_PROJECT_OWNER`: settled by the approved instructions dated 2026-08-01.
- `BLOCKER_BEFORE_CODING`: a minimum answer is required to finalize the SRS, RBAC, logical data model, API boundary, or survey/case lifecycle.
- `REQUIRED_BEFORE_PRODUCTION`: implementation can be logically designed without the final value, but the decision is required before production or the pilot gate.
- `DEFERRED_POST_V1`: explicitly excluded from Version 1.
- `DUPLICATE_OF_OTHER_DECISION`: used only in the legacy mapping; duplicates are not retained as standalone canonical decisions.

## Reading rule

Each recommendation below is engineering guidance, not an approved requirement. A decision closes only when the project owner supplies the requested short answer and it is recorded in `docs/DECISION_LOG.md`. Approved source and owner decisions remain in force while a broader decision is open.

## Minimum Decisions Required Before Database and API Design

Only the following decisions are coding blockers. Production settings such as Azure region, final RPO/RTO, email ownership, and final retention durations are intentionally excluded unless their answer changes the logical model.

1. `DEC-001` - approve the SRS and document-precedence rule.
2. `DEC-003` - approve stable permissions and case-action grants.
3. `DEC-004` - approve data-scope hierarchy and intersection rules.
4. `DEC-005` - approve multi-role, deny-precedence, temporary-access, and assignment semantics.
5. `DEC-007` - define the response-level rating used for case priority and aggregates.
6. `DEC-008` - define the configurable minimum-reason validation model.
7. `DEC-009` - approve survey publication, activation, withdrawal, rollback, and draft concurrency states.
8. `DEC-010` - approve QR-source assignment history and relinking semantics.
9. `DEC-011` - approve follow-up-case terminology, states, transitions, closure, and reopening.
10. `DEC-013` - approve contact-consent evidence and phone-data lifecycle fields.
11. `DEC-014` - approve the Version 1 metric dictionary.
12. `DEC-015` - approve a non-AI method for dissatisfaction-reason reporting.
13. `DEC-016` - approve the logical Entra identity, provisioning, and authorization-mapping model.
14. `DEC-022` - identify the governing privacy/legal framework insofar as it changes consent, data rights, or required records.
15. `DEC-024` - approve the minimum audit-event schema and append-only integrity model.

## Canonical decisions

### DEC-001 - SRS approval and document precedence

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source cover and Sections 15, 17, and 19; `AGENTS.md`; `docs/OPEN_QUESTIONS.md` OQ-001; `docs/PROJECT_STATUS.md`; `docs/phase-0/PROJECT_SCOPE.md`; `docs/phase-0/ACCEPTANCE_CRITERIA.md`.
- **Why required:** the architecture names an SRS that was not present. This task creates a draft, but approval and conflict precedence are still required before the requirements baseline can be final.
- **Available options:** (A) approve the new draft and a precedence order; (B) provide another SRS and reconcile it; (C) keep the architecture source as the only approved requirements source and defer SRS approval.
- **Recommended option:** A. For conflicts, use approved ADRs for architecture changes, dated project-owner decisions for non-architecture policy, the preserved source DOCX, then the approved SRS as elaboration; transcriptions and matrices remain derivative aids.
- **Security impact:** prevents weaker derivative wording from overriding security requirements.
- **Privacy impact:** makes the authority for consent, retention, and data-rights rules explicit.
- **User-experience impact:** avoids contradictory patient and staff workflows.
- **Operational impact:** creates a stable change-control gate.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-001: APPROVE draft SRS and precedence <ordered list>` or `DEC-001: REPLACE with <document/path>; precedence <ordered list>`.

### DEC-002 - Canonical role names and shared-dashboard grouping

- **Current status:** `RESOLVED_BY_PROJECT_OWNER`
- **Source documents:** source Sections 3 and 17; owner decisions 9-13; OQ-002 and OQ-003; `docs/phase-0/USER_ROLES.md`; `docs/phase-0/RBAC_MATRIX.md`.
- **Why required:** role identifiers and navigation groupings must not be confused with separately deployed applications.
- **Available options:** (A) five canonical roles in one shared staff dashboard; (B) separate Senior Management role; (C) separate dashboard applications.
- **Recommended option:** A, which is now approved.
- **Security impact:** keeps authorization in backend policy instead of navigation labels.
- **Privacy impact:** enables explicit exclusion of doctor-evaluation details from Quality/Patient Experience.
- **User-experience impact:** one application presents permission-dependent navigation.
- **Operational impact:** avoids duplicate dashboard implementations.
- **Blocks coding:** No; resolved.
- **Blocks production only:** No.
- **Exact short answer format:** `RESOLVED: SUPER_ADMIN, GENERAL_MANAGER, CHIEF_MEDICAL_OFFICER, DEPARTMENT_MANAGER, QUALITY_PATIENT_EXPERIENCE; Senior Management is a navigation grouping; one shared staff dashboard.`

### DEC-003 - Permission catalog and exact default grants

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Sections 3, 4, 11, 12, and 14; OQ-004; `docs/phase-0/USER_ROLES.md`; `docs/phase-0/RBAC_MATRIX.md`; `docs/phase-0/SECURITY_REQUIREMENTS.md`.
- **Why required:** broad role prose does not define every case, export, phone, audit, and management command. Backend policy and negative authorization tests need stable identifiers.
- **Available options:** (A) approve the proposed granular catalog/default grants in `RBAC_MATRIX.md`; (B) approve it with corrections; (C) define a different catalog.
- **Recommended option:** A with default deny for every capability not expressly granted, and separate permissions for read, export, assignment, status changes, internal notes, publication, decryption, and administration.
- **Security impact:** closes broken-access-control gaps.
- **Privacy impact:** limits sensitive responses, doctor details, exports, and phone decryption.
- **User-experience impact:** produces predictable navigation and action availability.
- **Operational impact:** makes access reviews and support diagnoses auditable.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-003: APPROVE RBAC_MATRIX permission catalog/default grants` or `DEC-003: APPROVE EXCEPT <permission>=<role/scope correction>`.

### DEC-004 - Data-scope hierarchy and intersection

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Sections 3-5; OQ-005; `docs/phase-0/USER_ROLES.md`; `docs/phase-0/RBAC_MATRIX.md`; `docs/phase-0/SECURITY_REQUIREMENTS.md`.
- **Why required:** department, unit, floor, location, QR source, response, case, report, and doctor-related access must be represented consistently in queries and APIs.
- **Available options:** (A) strict organization hierarchy with inherited descendants plus a doctor-data qualifier; (B) independent object assignments; (C) hybrid explicit scopes.
- **Recommended option:** C: explicit department assignments inherit only approved descendants; floor/location relationships are modeled explicitly; object access is the intersection of permission, assigned scope, and doctor-data eligibility.
- **Security impact:** prevents cross-department and doctor-data leakage.
- **Privacy impact:** minimizes staff access to patient-linked content.
- **User-experience impact:** keeps filters and result sets aligned with authorization.
- **Operational impact:** supports multi-department assignments without ad hoc query rules.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-004: scope model = <hierarchical|explicit|hybrid>; department inheritance = <rule>; doctor qualifier = <rule>`.

### DEC-005 - Multi-role, denial, temporary-access, and assignment semantics

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Sections 3, 4, and 11; OQ-006; `docs/phase-0/USER_ROLES.md`; `docs/phase-0/RBAC_MATRIX.md`.
- **Why required:** the authorization model must define whether assignments combine and how conflicts and time-limited access behave.
- **Available options:** (A) one role per user; (B) multiple roles with union of grants; (C) multiple assignments with explicit deny precedence and effective dates.
- **Recommended option:** C. Combine explicit grants only within their scopes, make explicit deny override grant, make doctor-data eligibility an additional mandatory condition, and audit effective-dated temporary assignments.
- **Security impact:** avoids privilege escalation through overlapping roles.
- **Privacy impact:** preserves least privilege under multi-department staffing.
- **User-experience impact:** reduces surprising access changes.
- **Operational impact:** supports temporary cover and timely revocation.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-005: multi-role <yes/no>; grant combination <rule>; deny precedence <rule>; temporary access <allowed/not allowed + expiry rule>`.

### DEC-006 - Unified low-rating trigger and priority thresholds

- **Current status:** `RESOLVED_BY_PROJECT_OWNER`
- **Source documents:** source Sections 7 and 8; owner decisions 5-7 and 21; OQ-007; `docs/phase-0/SURVEY_RULES.md`; `docs/phase-0/ACCEPTANCE_CRITERIA.md`.
- **Why required:** the former drafts allowed a configurable comment threshold to diverge from the fixed case trigger.
- **Available options:** (A) separate thresholds; (B) one fixed Version 1 rule; (C) configurable case threshold.
- **Recommended option:** B, which is now approved: any rating at or below 3 requires a reason and creates a follow-up case; 3/2/1 map to Medium/High/Critical.
- **Security impact:** no material impact.
- **Privacy impact:** low-rating reason text may contain sensitive information and remains protected.
- **User-experience impact:** gives one predictable validation rule.
- **Operational impact:** aligns case queues and daily reports.
- **Blocks coding:** No; resolved.
- **Blocks production only:** No.
- **Exact short answer format:** `RESOLVED: any rating <=3 requires a valid reason and creates a case; 3=MEDIUM, 2=HIGH, 1=CRITICAL.`

### DEC-007 - Rating evaluation unit and case-priority basis

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Sections 7, 8, and 10; OQ-008; `docs/architecture/ARCHITECTURE_AUDIT.md`; `docs/phase-0/SURVEY_RULES.md`; `docs/phase-0/REPORTING_REQUIREMENTS.md`.
- **Why required:** one response may contain several rating answers; the case priority and aggregate grain must be deterministic.
- **Available options:** (A) lowest rating answer in the response; (B) average response rating; (C) separate case per low-rated question; (D) category-specific rule.
- **Recommended option:** A for one case per response, storing all triggering answers; use separately defined metric formulas for reporting.
- **Security impact:** no material impact.
- **Privacy impact:** one case per response avoids unnecessary duplication of patient contact data.
- **User-experience impact:** does not change the patient flow.
- **Operational impact:** determines queue priority and case cardinality.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-007: cases per response = <one|per triggering answer>; priority basis = <lowest|average|other>`.

### DEC-008 - Minimum reason validation semantics

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Section 7; owner decision 6; OQ-009; `docs/phase-0/SURVEY_RULES.md`.
- **Why required:** “configured minimum” is approved, but the unit, normalization, default, and relationship between the suggested four-word and 20-character limits remain undefined.
- **Available options:** (A) character minimum only; (B) word and character minimums; (C) locale-specific validation policies.
- **Recommended option:** A: a configurable normalized Unicode character minimum and maximum, with whitespace collapsed; do not use mandatory word counts across Turkish and Arabic.
- **Security impact:** server validation and request limits reduce abuse.
- **Privacy impact:** a restrained maximum reduces unnecessary sensitive free text.
- **User-experience impact:** avoids inconsistent multilingual word counting.
- **Operational impact:** makes client/API validation identical.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-008: minimum unit = <characters|words+characters|locale policy>; default minimum = <n>; maximum = <n>; normalization = <rule>`.

### DEC-009 - Survey publication and version lifecycle

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Section 6; owner decisions 8 and 20; OQ-010; `docs/phase-0/SURVEY_RULES.md`; `docs/phase-0/ACCEPTANCE_CRITERIA.md`.
- **Why required:** Admin ownership and published immutability are approved, but activation, withdrawal, rollback, reactivation, approval evidence, and concurrent-draft rules determine state and uniqueness constraints.
- **Available options:** (A) one draft and one active published version, rollback by new version; (B) multiple drafts and scheduled activation; (C) mutable active pointer with version reactivation.
- **Recommended option:** A, with prospective withdrawal and rollback only by publishing a new immutable version; store publisher, timestamp, and source version.
- **Security impact:** publication and withdrawal require backend permission and audit events.
- **Privacy impact:** preserves exact patient-facing wording and consent evidence.
- **User-experience impact:** prevents patients seeing partially translated drafts.
- **Operational impact:** creates a simple, recoverable lifecycle.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-009: drafts per template = <one|many>; activation = <immediate|scheduled>; rollback = <new version|reactivate>; withdrawal = <rule>`.

### DEC-010 - QR-source lifecycle, history, and physical-label control

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Section 5; owner decisions 15-19; OQ-011; `docs/phase-0/SURVEY_RULES.md`; `docs/phase-0/ACCEPTANCE_CRITERIA.md`.
- **Why required:** relinking a physical code can change its meaning prospectively; history and invalid/deactivated behavior affect the logical model and API.
- **Available options:** (A) mutate current assignment only; (B) effective-dated assignment history; (C) rotate to a new public code for every change.
- **Recommended option:** B, with immutable response capture of the resolved source context; require C when a label is lost, compromised, or repurposed across materially different contexts.
- **Security impact:** supports revocation, code rotation, and audit.
- **Privacy impact:** opaque codes continue to reveal no internal or patient data.
- **User-experience impact:** enables a safe unavailable/deactivated message.
- **Operational impact:** links printed-label inventory to the correct location over time.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-010: assignment history <yes/no>; relink approval <role>; rotation triggers <list>; deactivated response <message/action>`.

### DEC-011 - Follow-up case terminology and lifecycle

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Sections 8, 10, and 14; owner decisions 21-23; OQ-012; `docs/phase-0/USER_ROLES.md`; `docs/phase-0/RBAC_MATRIX.md`; `docs/phase-0/REPORTING_REQUIREMENTS.md`.
- **Why required:** a follow-up case is approved, but “complaint” must not be treated as a synonym without approval; state transitions and reopen/close behavior determine the database and commands.
- **Available options:** (A) every low-rating case is a complaint; (B) complaint is a separate optional classification; (C) no complaint concept in Version 1.
- **Recommended option:** B. Use `FollowUpCase` as the operational entity; classify a complaint only through a separate governed action. Approve a small explicit state machine and record every transition in activity history.
- **Security impact:** status commands need granular permission and audit.
- **Privacy impact:** avoids over-classifying patient feedback as a formal complaint.
- **User-experience impact:** gives staff clear status meanings.
- **Operational impact:** enables consistent queues, closure metrics, reopen handling, and later SLA policies without guessing durations.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-011: complaint relation = <all|separate classification|not V1>; statuses = <ordered list>; allowed transitions = <list>; reopen = <rule>`.

### DEC-012 - Version 1 doctor-evaluation unit

- **Current status:** `RESOLVED_BY_PROJECT_OWNER`
- **Source documents:** source Sections 3, 5, and 18; owner decisions 11, 19, and 32; OQ-013; `docs/phase-0/PROJECT_SCOPE.md`; `docs/phase-0/USER_ROLES.md`.
- **Why required:** doctor-related surveys must not accidentally identify or score a named physician.
- **Available options:** (A) named physician; (B) doctor-service experience by department/unit/location; (C) defer all doctor surveys.
- **Recommended option:** B, which is now approved by combining location-specific doctor QR analysis with the explicit named-physician exclusion.
- **Security impact:** doctor-response access remains limited to Super Admin, General Manager, and Chief Medical Officer.
- **Privacy impact:** excludes physician identifiers and named-physician evaluation.
- **User-experience impact:** patients evaluate the doctor-service experience at the QR source, not a named individual.
- **Operational impact:** supports location-level analysis only.
- **Blocks coding:** No; resolved.
- **Blocks production only:** No.
- **Exact short answer format:** `RESOLVED: doctor-service experience by authorized department/unit/location; no named physician in Version 1.`

### DEC-013 - Contact consent and phone-data lifecycle

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Sections 8 and 12; owner decisions 2, 22, and 27; OQ-014; `docs/phase-0/SURVEY_RULES.md`; `docs/phase-0/DATA_RETENTION.md`; `docs/phase-0/SECURITY_REQUIREMENTS.md`.
- **Why required:** the schema/API must know what consent evidence, contact purpose, phone normalization, withdrawal, and deletion state to preserve.
- **Available options:** (A) explicit contact-request consent with versioned notice evidence; (B) notice only; (C) do not collect phone numbers in Version 1.
- **Recommended option:** A, with optional unchecked request, locale and notice-version evidence, purpose limitation to requested follow-up, normalized encrypted value, masked display, and a governed withdrawal/deletion state.
- **Security impact:** phone access requires `phone.decrypt`, step-up authentication, and audit.
- **Privacy impact:** establishes purpose, minimization, consent evidence, and rights handling.
- **User-experience impact:** makes contact optional and understandable in all three languages.
- **Operational impact:** defines who may contact the patient and how completion is recorded.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-013: consent model <explicit/versioned|notice-only|no phone>; allowed purpose <text>; phone format <rule>; withdrawal/deletion <rule>`.

### DEC-014 - Version 1 metric dictionary

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Section 10; owner decision 24; OQ-015; `docs/phase-0/REPORTING_REQUIREMENTS.md`; `docs/phase-0/ACCEPTANCE_CRITERIA.md`.
- **Why required:** averages, rates, trends, comparisons, and case durations need one grain, denominator, time basis, null policy, and rounding rule across APIs, exports, and dashboards.
- **Available options:** (A) approve a centralized Version 1 metric dictionary before aggregate API design; (B) define metrics screen by screen; (C) postpone reporting design.
- **Recommended option:** A. Keep true participation rate excluded until an eligible-visit denominator exists.
- **Security impact:** metric queries and exports remain scoped.
- **Privacy impact:** aggregated views should avoid unnecessary record-level detail.
- **User-experience impact:** prevents contradictory dashboard values.
- **Operational impact:** makes daily/monthly snapshots and acceptance tests reproducible.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-014: APPROVE metric dictionary v1` or `DEC-014: APPROVE EXCEPT <metric>=<formula/grain/time-zone correction>`.

### DEC-015 - Non-AI dissatisfaction-reason method

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Sections 6, 10, and 18; OQ-016; `docs/phase-0/REPORTING_REQUIREMENTS.md`.
- **Why required:** monthly reporting requires common reasons, while Version 1 has free text and excludes AI analysis. The choice changes data modeling and staff workflow.
- **Available options:** (A) authorized manual coding to an Admin-managed internal taxonomy; (B) add a patient-facing structured reason question; (C) remove/defer the metric; (D) prohibited AI analysis.
- **Recommended option:** A, with the original comment preserved, coding audited, and taxonomy versions retained; no inference from free text.
- **Security impact:** coding access must be scoped and audited.
- **Privacy impact:** avoids sending patient comments to an AI service.
- **User-experience impact:** does not lengthen the one-minute patient survey.
- **Operational impact:** adds a limited Quality/Patient Experience coding workflow.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-015: method = <manual taxonomy|patient structured reason|defer metric>; owner = <role>; taxonomy approval = <role>`.

### DEC-016 - Logical Entra identity and provisioning model

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Section 11; owner decision 29; OQ-017; `docs/phase-0/SECURITY_REQUIREMENTS.md`; `docs/phase-0/USER_ROLES.md`.
- **Why required:** API/session boundaries need stable subject identifiers, tenant restriction, provisioning/deprovisioning, claims validation, internal role assignment, and a non-production approach.
- **Available options:** (A) just-in-time internal record plus owner-assigned internal permissions; (B) Entra group-to-role synchronization; (C) pre-provisioned internal users only.
- **Recommended option:** A with tenant ID plus immutable Entra object ID as the external key, internal authorization as the policy source, explicit disable/deprovision handling, and separate non-production Entra registrations/test accounts.
- **Security impact:** prevents accepting identities from unintended tenants or trusting mutable claims as authorization.
- **Privacy impact:** minimizes copied directory attributes.
- **User-experience impact:** supports organizational SSO without patient accounts.
- **Operational impact:** defines onboarding, disablement, and test access.
- **Blocks coding:** Yes.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-016: provisioning = <JIT|group sync|pre-provisioned>; authorization source = <internal|Entra groups>; subject key = <tenant+object ID>; nonprod = <approach>`.

### DEC-017 - Production MFA, sessions, revocation, and break-glass

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Section 11; owner decision 29; OQ-017 and OQ-018; `docs/phase-0/SECURITY_REQUIREMENTS.md`; `docs/phase-0/RBAC_MATRIX.md`.
- **Why required:** production Conditional Access, session lifetime, privileged activation, revocation, and emergency access are hospital identity policies.
- **Available options:** hospital-standard Conditional Access; dedicated stricter application policy; no break-glass; audited emergency accounts.
- **Recommended option:** use hospital-approved Conditional Access with MFA and step-up for source-listed actions, short privileged elevation, immediate revocation propagation, and separately governed audited emergency access.
- **Security impact:** high; controls account takeover and privileged misuse.
- **Privacy impact:** reduces unauthorized access to patient-linked data.
- **User-experience impact:** balances SSO with prompts for sensitive actions.
- **Operational impact:** requires identity/security ownership and runbooks.
- **Blocks coding:** No, provided DEC-016 is approved.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-017: CA policy <name/ref>; session <duration>; step-up <duration/actions>; revocation <SLA>; break-glass <policy/ref>`.

### DEC-018 - Notification recipients, schedule, time zone, and email service

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Section 9; owner decision 23; OQ-019; `docs/phase-0/REPORTING_REQUIREMENTS.md`.
- **Why required:** Quality/Patient Experience is approved to receive the authorized daily report, but exact scoped recipients, cutoffs, time zone, sender, and monthly delivery remain open.
- **Available options:** fixed role recipients; configurable subscriptions constrained by permission; manually distributed reports.
- **Recommended option:** permission-scoped configurable subscriptions, Europe/Istanbul unless hospital policy names another zone, approved organizational sender, and secure dashboard links only.
- **Security impact:** prevents report delivery to unauthorized users.
- **Privacy impact:** email must contain no patient details.
- **User-experience impact:** avoids alert fatigue and gives relevant summaries.
- **Operational impact:** requires recipient ownership and bounce handling.
- **Blocks coding:** No.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-018: daily recipients <roles/scopes>; monthly recipients <roles/scopes>; cutoff/time zone <time+zone>; email service/sender <value>`.

### DEC-019 - Scheduled-job reliability policy

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Sections 9 and 17 Phase 9; OQ-020; `docs/phase-0/REPORTING_REQUIREMENTS.md`; `docs/phase-0/SECURITY_REQUIREMENTS.md`.
- **Why required:** retries, missed runs, idempotency, and alert escalation determine reliable production delivery.
- **Available options:** at-most-once; at-least-once with idempotency; manually recovered jobs.
- **Recommended option:** persisted at-least-once jobs with idempotent report/delivery keys, bounded exponential backoff, missed-run reconciliation, and operator alerts.
- **Security impact:** alerts must not expose patient data or tokens.
- **Privacy impact:** duplicate email summaries must still contain no patient data.
- **User-experience impact:** reduces missing or duplicate notifications.
- **Operational impact:** defines recovery and escalation duties.
- **Blocks coding:** No; generic persisted job semantics can be designed first.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-019: attempts <n>; backoff <schedule>; missed-run window <value>; alert owner/channel <value>; escalation <rule>`.

### DEC-020 - Export controls and large-export threshold

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Sections 3, 10, and 11; owner decisions 10, 12, and 24; OQ-021; `docs/phase-0/RBAC_MATRIX.md`; `docs/phase-0/REPORTING_REQUIREMENTS.md`.
- **Why required:** authorized export/print is approved, but large-volume step-up, async generation, expiry, watermarking, and download controls need production policy.
- **Available options:** synchronous size-limited export; asynchronous expiring export; disable record-level exports.
- **Recommended option:** small synchronous exports and large asynchronous encrypted-at-rest artifacts with step-up, short expiry, one-user authorization, download audit, and CSV-injection defenses.
- **Security impact:** reduces bulk exfiltration risk.
- **Privacy impact:** constrains copied patient-linked data.
- **User-experience impact:** provides predictable progress and secure downloads.
- **Operational impact:** requires cleanup and failed-generation monitoring.
- **Blocks coding:** No.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-020: large export = <rows/bytes>; step-up <yes/no>; async threshold <value>; expiry <duration>; watermark <rule>; download limit <rule>`.

### DEC-021 - Retention, anonymization/deletion, legal hold, and purge evidence

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Sections 2.4, 6, 8, 11, and 12; owner decision 27; OQ-022; `docs/phase-0/DATA_RETENTION.md`.
- **Why required:** every data category needs approved retention and disposition, but final durations do not block the logical model unless the governing policy requires a different record structure.
- **Available options:** category-specific deletion; anonymization with aggregate preservation; archival; legal-hold override; combinations by category.
- **Recommended option:** approve the category schedule in `DATA_RETENTION.md`, distinguish referential immutability from indefinite personal-data retention, and require auditable legal-hold and purge outcomes.
- **Security impact:** reduces excess data exposure and governs backup copies.
- **Privacy impact:** central to data minimization and rights fulfillment.
- **User-experience impact:** no direct survey change unless notice wording is affected.
- **Operational impact:** requires purge, failure reconciliation, and evidence ownership.
- **Blocks coding:** No, unless DEC-022 identifies a logical-model requirement not captured by DEC-013/DEC-024.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-021: attach/approve retention schedule with category, start event, period, disposition, legal-hold rule, backup treatment, and evidence owner.`

### DEC-022 - Governing privacy, legal, accreditation, and contractual framework

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** owner decision 27; OQ-023; `docs/architecture/ARCHITECTURE_AUDIT.md`; `docs/phase-0/DATA_RETENTION.md`; `docs/phase-0/SECURITY_REQUIREMENTS.md`.
- **Why required:** applicable obligations can change consent evidence, data-subject rights, localization, audit records, and deletion/anonymization design. Durations can remain a production gate.
- **Available options:** owner supplies the governing policy set; hospital privacy/legal officer validates a proposed set; proceed only with non-production synthetic data until identified.
- **Recommended option:** name the hospital privacy/legal owner and authoritative policy/regulatory references before logical schema approval; keep production data prohibited until the full policy is approved.
- **Security impact:** may impose breach, access, logging, and residency controls.
- **Privacy impact:** establishes lawful handling and rights obligations.
- **User-experience impact:** determines notice and consent content.
- **Operational impact:** identifies approval and incident authorities.
- **Blocks coding:** Yes for final schema/API approval; exploratory design may use synthetic data only.
- **Blocks production only:** No.
- **Exact short answer format:** `DEC-022: governing authorities/policies = <list>; privacy owner = <name/role>; required logical records/rights = <list or none>`.

### DEC-023 - Phone-encryption and key-management design

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Section 12; owner decision 27; OQ-024; `docs/phase-0/SECURITY_REQUIREMENTS.md`; `docs/phase-0/DATA_RETENTION.md`.
- **Why required:** the source fixes application-level encryption and Key Vault, while algorithm, envelope pattern, key versions, rotation, recovery, and re-encryption remain open.
- **Available options:** direct Key Vault cryptographic operations; envelope encryption with versioned data keys; application-managed symmetric key retrieved via Managed Identity.
- **Recommended option:** security-reviewed authenticated envelope encryption with version metadata, rotation and recovery tests, least-privileged Managed Identity, and no routine break-glass decryption.
- **Security impact:** high; protects confidentiality and recovery.
- **Privacy impact:** protects the only intended direct patient contact identifier.
- **User-experience impact:** no visible effect beyond masked display and step-up delays.
- **Operational impact:** requires key rotation, recovery, and monitoring runbooks.
- **Blocks coding:** No; use an explicit crypto interface and opaque ciphertext/version fields pending approval.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-023: algorithm/pattern <value>; key owner <role>; rotation <frequency/event>; re-encryption <rule>; recovery/break-glass <rule>`.

### DEC-024 - Audit-event schema and integrity model

- **Current status:** `BLOCKER_BEFORE_CODING`
- **Source documents:** source Sections 4, 8, 12, and 14; owner decision 27; OQ-025; `docs/phase-0/SECURITY_REQUIREMENTS.md`; `docs/phase-0/DATA_RETENTION.md`.
- **Why required:** modules and API commands need one minimum event envelope and a distinction between case activity, security audit, and technical telemetry. Retention and alert thresholds can remain production decisions.
- **Available options:** database append-only audit table; external immutable log; dual-write; atomic outbox-fed audit sink.
- **Recommended option:** transactionally append a structured audit event with actor, action, target type/opaque ID, scope, outcome, reason, UTC timestamp, correlation ID, and safe metadata; never include phone numbers, tokens, sessions, or patient free text.
- **Security impact:** supports investigation and unauthorized-access evidence.
- **Privacy impact:** avoids turning the audit store into a duplicate sensitive-data repository.
- **User-experience impact:** none except auditable sensitive actions.
- **Operational impact:** enables review/export and future tamper-evident replication.
- **Blocks coding:** Yes for the minimum schema and emission contract.
- **Blocks production only:** No; tamper storage, retention, alerting, and review cadence are production gates.
- **Exact short answer format:** `DEC-024: APPROVE minimum audit envelope <fields>; storage/integrity <approach>; prohibited payload fields <list>`.

### DEC-025 - Public-survey abuse and duplicate-control parameters

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Section 13; owner decision 28; OQ-026; `docs/phase-0/SURVEY_RULES.md`; `docs/phase-0/SECURITY_REQUIREMENTS.md`.
- **Why required:** the approved control combination needs values, false-positive handling, and a privacy-reviewed CAPTCHA/cookie policy.
- **Available options:** static limits; risk-tiered limits; WAF plus application limits; no CAPTCHA provider.
- **Recommended option:** layered WAF/API limits, idempotency and duplicate windows, short anonymous cookie, no aggressive fingerprinting, and CAPTCHA only after defined risk signals.
- **Security impact:** reduces automated abuse and duplicate cases.
- **Privacy impact:** limits tracking and requires provider review.
- **User-experience impact:** poor thresholds can block patients on shared hospital Wi-Fi.
- **Operational impact:** needs tuning and false-positive monitoring.
- **Blocks coding:** No; controls can be configurable.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-025: QR entropy <bits/chars>; IP/QR limits <values>; idempotency/duplicate windows <values>; minimum time <value>; cookie <duration>; CAPTCHA <provider/rules>`.

### DEC-026 - Azure region, environment placement, tiers, and budget

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Sections 2.4 and 17 Phase 11; owner decision 30; OQ-027; `docs/architecture/ARCHITECTURE_AUDIT.md`.
- **Why required:** the Azure service family is approved, but residency, subscription/resource-group isolation, Container Apps environments, tiers, autoscaling, and budget are deployment choices.
- **Available options:** single-region separated resource groups; separate subscriptions; multi-region production; shared or isolated Container Apps environments.
- **Recommended option:** choose the compliant region first, isolate Production at least by subscription or equivalent policy boundary, and size from pilot load with budget alerts.
- **Security impact:** affects blast radius and residency.
- **Privacy impact:** determines data location.
- **User-experience impact:** affects latency and capacity.
- **Operational impact:** affects cost, ownership, and promotion.
- **Blocks coding:** No.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-026: regions <list>; subscription/resource groups <layout>; Container Apps isolation <layout>; tiers/scaling <values>; monthly budget <value>`.

### DEC-027 - Azure network, ingress, DNS, certificate, and egress topology

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Sections 2.4 and 13; owner decisions 27 and 30; OQ-028; `docs/architecture/ARCHITECTURE_AUDIT.md`; `docs/phase-0/SECURITY_REQUIREMENTS.md`.
- **Why required:** “API not exposed outside required routes” needs a verifiable trust boundary.
- **Available options:** Front Door-only public ingress with private origins; public Container Apps ingress restricted by controls; internal API with frontend mediation.
- **Recommended option:** Front Door/WAF as the only public edge, restricted application origins, private PostgreSQL, managed DNS/certificates, and explicit outbound allowlists.
- **Security impact:** high; defines reachable surfaces.
- **Privacy impact:** constrains data paths to approved services.
- **User-experience impact:** affects availability and routing.
- **Operational impact:** requires DNS, certificate, and network ownership.
- **Blocks coding:** No if ingress assumptions remain adapter/configuration boundaries.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-027: public edge <service>; web/API ingress <rule>; DB connectivity <rule>; DNS/cert owner <role>; allowed egress <list>`.

### DEC-028 - Availability, backup, RPO/RTO, and disaster recovery

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Sections 2.4, 13, and 17 Phase 10; owner decision 27; OQ-029; `docs/phase-0/DATA_RETENTION.md`; `docs/phase-0/ACCEPTANCE_CRITERIA.md`.
- **Why required:** production recovery and service objectives require hospital risk acceptance, but do not change the core logical model.
- **Available options:** single-region restore; zone-redundant service; cross-region recovery; varying backup and restore-test schedules.
- **Recommended option:** owner-approved objectives based on clinical/operational impact, with encrypted backups and observed restore tests before launch.
- **Security impact:** protects availability and backup confidentiality.
- **Privacy impact:** backup retention and expired-data handling must follow DEC-021.
- **User-experience impact:** determines outage and data-loss tolerance.
- **Operational impact:** drives cost, runbooks, and test cadence.
- **Blocks coding:** No.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-028: availability <target>; RPO <duration>; RTO <duration>; backup retention <duration/ref>; restore test <frequency+owner>; DR scope <value>`.

### DEC-029 - Production operations, incident, deployment, and rollback ownership

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Sections 14 and 17; OQ-030; `docs/architecture/ARCHITECTURE_AUDIT.md`; `docs/phase-0/SECURITY_REQUIREMENTS.md`.
- **Why required:** alerts, incidents, security response, deployment approval, migration coordination, rollback, and support cannot be ownerless.
- **Available options:** hospital IT ownership; vendor/developer ownership; shared RACI; managed operations provider.
- **Recommended option:** approve a named RACI and escalation path, with independent security/privacy contacts and explicit production deployment/rollback authority.
- **Security impact:** determines detection and response speed.
- **Privacy impact:** determines breach and evidence handling.
- **User-experience impact:** affects outage communication and resolution.
- **Operational impact:** central to on-call, runbooks, and change control.
- **Blocks coding:** No.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-029: attach RACI for alerts, incidents, security/privacy response, deployment approval, migration, rollback, and support; escalation contacts <list>`.

### DEC-030 - Report-snapshot lifecycle

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Section 17 Phase 9; owner decision 24; OQ-031; `docs/phase-0/REPORTING_REQUIREMENTS.md`; `docs/phase-0/DATA_RETENTION.md`.
- **Why required:** format, immutability, regeneration, storage, expiry, and retention determine production artifact handling.
- **Available options:** immutable generated file; reproducible query definition only; immutable metadata plus regenerable file.
- **Recommended option:** immutable snapshot metadata and metric inputs/version, with an access-controlled generated PDF/XLSX artifact that may expire under DEC-021; regeneration creates a new audited artifact.
- **Security impact:** protects stored and downloaded reports.
- **Privacy impact:** limits artifact duplication and retention.
- **User-experience impact:** makes “as reported” values reproducible.
- **Operational impact:** requires storage cleanup and regeneration policy.
- **Blocks coding:** No; the reporting module can expose an artifact abstraction.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-030: snapshot record <fields>; formats <list>; immutable <yes/no>; regeneration <rule>; storage/expiry/retention <rule>`.

### DEC-031 - Multilingual content approval, fallback, and RTL quality gates

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Sections 2.1, 6, 7, and 17; owner decisions 3, 4, and 14; OQ-032; `docs/phase-0/SURVEY_RULES.md`; `docs/phase-0/ACCEPTANCE_CRITERIA.md`.
- **Why required:** Turkish, Arabic, and English are approved from launch and automatic browser detection is deferred, but content approvers, fallback, completeness, and Arabic RTL acceptance remain open.
- **Available options:** require complete approved translations before publication; allow fallback to a source language; allow partial surveys.
- **Recommended option:** require all three approved translations before publication, no patient-facing fallback for missing survey content, and native-language plus RTL visual/accessibility acceptance.
- **Security impact:** prevents unsafe or misleading localized instructions.
- **Privacy impact:** contact/privacy notices must be semantically equivalent.
- **User-experience impact:** high; ensures clear content and correct Arabic behavior.
- **Operational impact:** requires named language approvers and release evidence.
- **Blocks coding:** No; completeness validation can be modeled through DEC-009.
- **Blocks production only:** Yes.
- **Exact short answer format:** `DEC-031: source language <value>; approvers TR/AR/EN <roles>; fallback <rule>; publication completeness <rule>; RTL/a11y gate <owner+criteria>`.

### DEC-032 - Pilot locations, users, duration, criteria, and go/no-go owner

- **Current status:** `REQUIRED_BEFORE_PRODUCTION`
- **Source documents:** source Section 17 Phase 12; OQ-033; `docs/phase-0/PROJECT_SCOPE.md`; `docs/phase-0/ACCEPTANCE_CRITERIA.md`.
- **Why required:** the pilot scope is partly fixed, but its concrete participants and measurable exit criteria are not.
- **Available options:** two or three locations; staged or simultaneous start; different durations and acceptance thresholds.
- **Recommended option:** two representative locations first, a time-boxed pilot, named staff, measurable security/accessibility/reporting criteria, and one accountable go/no-go owner.
- **Security impact:** pilot authorization and real-data use require production-equivalent controls.
- **Privacy impact:** pilot privacy notices, consent, retention, and support must be approved.
- **User-experience impact:** validates the one-minute mobile workflow and all languages.
- **Operational impact:** determines training, support, monitoring, and rollout.
- **Blocks coding:** No.
- **Blocks production only:** Yes; specifically blocks pilot launch and wider rollout.
- **Exact short answer format:** `DEC-032: locations <list>; users <list/roles>; dates/duration <value>; success/stop criteria <list>; go/no-go owner <role/name>`.

### DEC-033 - Version 1 exclusions and future enhancements

- **Current status:** `DEFERRED_POST_V1`
- **Source documents:** source Sections 13 and 18; owner decisions 4, 8, 25, 26, 28, 31, and 32; `docs/phase-0/PROJECT_SCOPE.md`.
- **Why required:** future-ready boundaries must not become accidental Version 1 scope.
- **Available options:** keep excluded; approve later scope/ADR; include now.
- **Recommended option:** keep deferred: browser-language detection, manager question editing, HIS integration, Power BI, SMS/WhatsApp, per-visit tokens, mobile apps, AI comment analysis, named-physician evaluation, true participation rate, and Microservices.
- **Security impact:** avoids premature external data flows and distributed attack surface.
- **Privacy impact:** avoids unapproved messaging, visit linkage, AI processing, and named-person evaluation.
- **User-experience impact:** preserves a focused QR/mobile web workflow.
- **Operational impact:** limits Version 1 support burden.
- **Blocks coding:** No; excluded from Version 1.
- **Blocks production only:** No.
- **Exact short answer format:** `DEFERRED_POST_V1; any proposed inclusion requires a dated scope decision and an ADR when architectural.`

## Legacy open-question mapping

The original 33 IDs remain only for traceability; they are not independent decision records.

| Original question | Canonical decision | Disposition |
| --- | --- | --- |
| OQ-001 | DEC-001 | Canonical |
| OQ-002 | DEC-002 | Canonical topic |
| OQ-003 | DEC-002 | `DUPLICATE_OF_OTHER_DECISION` - dashboard assignment is part of role taxonomy |
| OQ-004 | DEC-003 | Canonical |
| OQ-005 | DEC-004 | Canonical |
| OQ-006 | DEC-005 | Canonical |
| OQ-007 | DEC-006 | Resolved by project owner |
| OQ-008 | DEC-007 | Canonical |
| OQ-009 | DEC-008 | Canonical |
| OQ-010 | DEC-009 | Canonical |
| OQ-011 | DEC-010 | Canonical |
| OQ-012 | DEC-011 | Canonical |
| OQ-013 | DEC-012 | Resolved by project owner |
| OQ-014 | DEC-013 | Canonical |
| OQ-015 | DEC-014 | Canonical |
| OQ-016 | DEC-015 | Canonical |
| OQ-017 | DEC-016 and DEC-017 | Split by logical-design and production-configuration gates |
| OQ-018 | DEC-017 | Canonical production topic |
| OQ-019 | DEC-018 | Canonical |
| OQ-020 | DEC-019 | Canonical |
| OQ-021 | DEC-020 | Canonical |
| OQ-022 | DEC-021 | Canonical |
| OQ-023 | DEC-022 | Canonical |
| OQ-024 | DEC-023 | Canonical |
| OQ-025 | DEC-024 | Canonical |
| OQ-026 | DEC-025 | Canonical |
| OQ-027 | DEC-026 | Canonical |
| OQ-028 | DEC-027 | Canonical |
| OQ-029 | DEC-028 | Canonical |
| OQ-030 | DEC-029 | Canonical |
| OQ-031 | DEC-030 | Canonical |
| OQ-032 | DEC-031 | Canonical |
| OQ-033 | DEC-032 | Canonical |

`DEC-033` consolidates approved exclusions and future-enhancement markers that were repeated outside the 33-question register.

## Decision-marker coverage

- `docs/architecture/ARCHITECTURE_AUDIT.md`: substantive markers map to DEC-001 through DEC-031; detailed deployment and privacy bullets are subquestions of DEC-021 through DEC-029.
- `docs/phase-0/PROJECT_SCOPE.md`: DEC-001 through DEC-016, DEC-021, DEC-022, DEC-026 through DEC-029, and DEC-032.
- `docs/phase-0/USER_ROLES.md`: DEC-002 through DEC-005, DEC-011, DEC-012, DEC-016, and DEC-017.
- `docs/phase-0/RBAC_MATRIX.md`: DEC-003 through DEC-005, DEC-011, DEC-013, DEC-017, DEC-020, and DEC-021.
- `docs/phase-0/SURVEY_RULES.md`: DEC-006 through DEC-010, DEC-013, DEC-025, and DEC-031.
- `docs/phase-0/REPORTING_REQUIREMENTS.md`: DEC-007, DEC-011, DEC-014, DEC-015, DEC-018 through DEC-020, DEC-030 through DEC-032.
- `docs/phase-0/SECURITY_REQUIREMENTS.md`: DEC-003 through DEC-005, DEC-013, DEC-016, DEC-017, DEC-022 through DEC-029.
- `docs/phase-0/DATA_RETENTION.md`: category placeholders and policy bullets consolidate into DEC-013, DEC-021 through DEC-024, DEC-025, and DEC-030.
- `docs/phase-0/ACCEPTANCE_CRITERIA.md`: DEC-001, DEC-003 through DEC-010, DEC-014, DEC-015, DEC-018 through DEC-021, DEC-026 through DEC-032.
- `docs/PROJECT_STATUS.md`: DEC-001 and the minimum blocker set above.
- `docs/adr/README.md`: bracketed text is template metadata, not a project decision; no canonical decision is created for those placeholders.
