# Architecture Audit

## Document control

- Project: Medar Patient Experience Platform
- Audited source: `docs/source/Technical_Architecture_Implementation_Plan.docx`, Version 1.0, dated August 1, 2026
- Audit date: August 1, 2026
- Scope: architecture and documentation baseline only
- Status: Draft for project-owner review

> Status update (2026-08-01): this audit preserves the findings that existed before the latest project-owner decisions. Current canonical statuses and deduplicated questions are maintained in `docs/phase-0/OWNER_DECISION_PACKET.md`; resolved findings here must not be treated as still open.

## Classification used in this audit

- **Source requirement** means the source document states the behavior, constraint, technology, or scope boundary.
- **Architectural recommendation** means this audit proposes a course of action; it is not approved merely because it appears here.
- **[DECISION REQUIRED]** means the source does not settle the matter and project-owner approval is required.

No recommendation in this audit replaces a source requirement.

## Executive assessment

The source provides a strong, pragmatic starting architecture for a solo-developed hospital platform. Its Modular Monolith, explicit backend authorization, immutable survey versions, application-level phone encryption, integration outbox, and phased vertical-slice roadmap are coherent and appropriately constrain early complexity.

The document is not yet sufficient as a production design. The most important gaps concern the missing SRS, precise RBAC/data scopes, the relationship between configurable low-rating thresholds and the fixed negative-case threshold, consent and retention rules, identity configuration, recovery objectives, Azure network topology, and measurable definitions for reports. These decisions should be resolved at the gates identified below.

## Strengths of the current architecture

1. **Proportionate system shape.** Section 1 deliberately selects a Modular Monolith and avoids premature Microservices complexity for a solo developer.
2. **Separation without distribution.** Sections 1, 2, and 16 separate the Next.js frontend, NestJS API, Worker, and database while retaining a single repository and operational model.
3. **Backend authorization model.** Section 4 explicitly requires both RBAC and data-scope/row-level authorization and rejects UI-only enforcement.
4. **Historical correctness.** Section 6 makes published survey versions immutable in practice and permanently links each response to the version answered.
5. **Privacy-aware QR design.** Section 5 uses an opaque public code rather than embedding department or location information in the QR URL.
6. **Actionable service-recovery workflow.** Section 8 defines negative-case creation, priority, ownership fields, timestamps, and append-only activity history.
7. **Reduced notification fatigue.** Section 9 separates in-app notification from scheduled daily summaries and excludes patient details from email.
8. **Identity delegation.** Section 11 delegates production staff authentication to Microsoft Entra ID and identifies operations that require re-authentication or step-up MFA.
9. **Sensitive-data controls.** Section 12 requires application-level phone encryption, Key Vault protection, masked display, limited decryption permission, and audit logging.
10. **Layered security.** Section 13 covers perimeter, network, application, abuse-prevention, and safe-error controls rather than relying on a single safeguard.
11. **Observability split.** Section 14 distinguishes security/administrative audit events from technical telemetry.
12. **Integration foresight.** Section 15 introduces an integration outbox before any external integration exists, limiting future coupling.
13. **Incremental roadmap.** Section 17 moves from requirements and system design to a minimal vertical slice, dashboards, hardening, deployment, and pilot.
14. **Explicit scope exclusions.** Section 18 excludes high-risk expansion items such as HIS integration, named-physician evaluation, a mobile app, AI analysis, Microservices, and true response-rate calculation from Version 1.

## Contradictions and ambiguous terminology

| ID | Source | Finding | Impact |
| --- | --- | --- | --- |
| A-01 | Sections 6, 7, and 8 | The low-rating threshold is configurable per survey/question, but a `FollowUpCase` is always created for a rating of 3 or below. It is unclear whether these are deliberately separate thresholds. | Comment enforcement and case creation can diverge unexpectedly. |
| A-02 | Sections 7 and 8 | “A rating” and “lowest rating” are not defined as question-level, response-level, category-level, or overall values. | Priority, case creation, and reporting may calculate different results. |
| A-03 | Section 7 | The initial comment limits require at least four words and at least 20 characters, but the document does not state whether both must pass, how words are counted across three languages, or whether the suggested values are approved defaults. | Validation may be inconsistent across client, API, and languages. |
| A-04 | Sections 3 and 17 | “One Application, Three Dashboard Types” coexists with five named staff roles and four interfaces in Phase 1. “Senior Management” appears to group the General Manager and Chief Medical Officer but is not defined as a role. | UI routing and role taxonomy may be mis-modeled. |
| A-05 | Sections 3, 10, and 18 | The system reports “doctors' evaluations,” while Version 1 excludes evaluation of a specific named physician. The supported unit of analysis for doctor-related surveys is not explicit. | Survey design and authorization could accidentally identify a physician. |
| A-06 | Sections 5 and 6 | A QR source may have its linked survey changed “at any time,” while published versions and historical response links are immutable. The prospective behavior and audit requirements for relinking are not specified. | A physical label could silently change meaning without a governed history. |
| A-07 | Sections 8 and 10 | Monthly reports require “most common reasons for dissatisfaction,” but initial question types are rating and free text, and AI comment analysis is excluded from Version 1. No structured reason taxonomy or manual coding workflow is defined. | The report requirement is not implementable as written. |
| A-08 | Sections 6 and 8 versus retention references in Sections 2 and 11 | Responses remain “permanently” linked to a survey version and case edits are never deleted, but retention settings and hospital policy may require deletion or anonymization. | Referential permanence could be confused with unlimited personal-data retention. |
| A-09 | Sections 9 and 17 | Daily report recipients are described as “each manager,” while Quality/Patient Experience also receives the daily report and exact recipients are not defined. | Confidential information could be sent to the wrong audience. |
| A-10 | Sections 11 and 13 | “The API is not exposed directly outside of the required routes” is not a concrete trust-boundary or ingress rule. | Azure routing and security controls cannot be validated from this wording. |
| A-11 | Section 15 | The table is named `integration_outbox`, but the created item is called an “Event record.” Contract, lifecycle, and atomic-write semantics are not stated. | Implementations may create two concepts or lose delivery guarantees. |
| A-12 | Sections 3 and 8 | The source alternates between “negative cases” and “complaints.” It is unclear whether every negative case is a complaint or whether complaint is a separate classification. | Statuses, dashboards, and reports may use inconsistent entities. |

## Numbering and document-structure errors

The main section numbering from 1 through 19 is sequential; no missing or duplicated top-level number was found. The following structural issues remain:

1. Section 3 places role names at Heading 3 without an intervening Heading 2 grouping.
2. Section 5 uses “Important note” at Heading 3 directly under a Heading 1.
3. Section 6 uses Heading 3 for “Initial question types” and Heading 2 for “Versioning,” producing an inconsistent hierarchy.
4. Section 9 places both mechanisms at Heading 3 directly under a Heading 1.
5. Section 3's title says “Three Dashboard Types,” but the body is organized by five staff roles; the grouping of roles into dashboard types is not documented.
6. The cover references an SRS v1.0 and Section 15 references SRS Section 7, but the SRS is not present in the repository. This prevents a complete cross-document audit.
7. The DOCX contains comments, footnotes, and endnotes parts, but they contain no substantive comments/notes. These appear to be empty document-template structures rather than review content.

## Missing decisions

The following are unresolved and are tracked in `docs/OPEN_QUESTIONS.md`:

- [DECISION REQUIRED] Approve or provide the referenced SRS v1.0 and establish precedence between it, this architecture document, and later owner decisions.
- [DECISION REQUIRED] Approve the canonical role taxonomy, role-to-dashboard mapping, permission catalog, assignment model, and data-scope rules.
- [DECISION REQUIRED] Define the exact calculation scope for low ratings, case creation, priority, averages, percentages, trends, and resolution time.
- [DECISION REQUIRED] Reconcile configurable low-rating thresholds with the fixed 3-or-below case trigger.
- [DECISION REQUIRED] Define case/complaint terminology, statuses, permitted transitions, closure/reopen rules, and service-level targets.
- [DECISION REQUIRED] Define patient contact consent wording, lawful basis/policy, phone access, verification, use, retention, and deletion.
- [DECISION REQUIRED] Define survey translation approval, fallback, publishing approval, and rollback processes.
- [DECISION REQUIRED] Define QR source reassignment history, activation timing, rotation, and physical label governance.
- [DECISION REQUIRED] Define notification recipients, local time zone, schedule, email service, retry/escalation, and report snapshot rules.
- [DECISION REQUIRED] Define report formulas, date/time boundaries, export limits, and how dissatisfaction reasons are obtained without Version 1 AI analysis.
- [DECISION REQUIRED] Define production Entra tenant/app registrations, claim mapping, provisioning/deprovisioning, Conditional Access, session lifetime, and emergency access.
- [DECISION REQUIRED] Select Azure region(s), environment topology, network ingress/egress, DNS/certificates, subscriptions/resource groups, and service tiers.
- [DECISION REQUIRED] Approve RPO, RTO, backup retention, restore-test frequency, availability targets, and disaster-recovery scope.
- [DECISION REQUIRED] Approve retention/anonymization/deletion schedules for every data and log category.

## Security gaps needing later clarification

These gaps do not negate the source controls; they identify design details required to implement and verify them.

1. **Threat model and data classification.** Phase 1 calls for a threat model, but data classes, trust boundaries, attacker scenarios, and privacy impact assessment are not yet defined.
2. **Authorization semantics.** Role names are listed, but permission identifiers, scope inheritance, deny precedence, multi-department assignments, object-level checks, and cache invalidation are missing.
3. **Public survey protection.** Token entropy, token rotation, anonymous-cookie lifetime, idempotency lifetime, minimum completion time, rate-limit values, CAPTCHA provider/privacy, and abuse-event retention are unresolved.
4. **Encryption design.** Algorithm, envelope-encryption pattern, key versioning, rotation, re-encryption, failure handling, and recovery access are not specified.
5. **Identity lifecycle.** Entra claim validation, tenant restrictions, group/role mapping, user deactivation, privileged-role activation, and emergency access are missing.
6. **Session and CSRF model.** Cookie boundaries, session store, expiration, revocation, CSRF pattern, and interaction with Next.js/NestJS hosting are not defined.
7. **Audit integrity.** Event schema, timestamp authority, correlation IDs, immutability/tamper evidence, access to logs, retention, export, and alerting are unspecified.
8. **Export controls.** “Large volume” has no threshold; watermarking, purpose capture, row limits, asynchronous generation, expiry, download auditing, and CSV injection prevention are not specified.
9. **Secrets and workload identity.** Managed Identity is stated for Key Vault, but identities, least-privilege access, rotation, local-development handling, and break-glass processes require design.
10. **Software supply chain.** Dependency scanning appears in Phase 10; source provenance, lockfile policy, container scanning, SBOM, secret scanning, and patch response need definition before production.
11. **Security incident handling.** Detection ownership, alert routes, triage, containment, evidence retention, and breach-response procedures are absent.

## Deployment questions

- [DECISION REQUIRED] Which Azure region and data residency constraints apply?
- [DECISION REQUIRED] Are Development, Staging, and Production hosted in separate subscriptions, resource groups, or both?
- [DECISION REQUIRED] Are Container Apps environments shared or isolated by environment and workload?
- [DECISION REQUIRED] How do Front Door, private endpoints, Container Apps ingress, DNS, and the database network connect?
- [DECISION REQUIRED] What outbound network destinations are permitted for Entra, email, telemetry, and future integrations?
- [DECISION REQUIRED] Which service tiers, autoscaling limits, concurrency limits, and cost budgets apply?
- [DECISION REQUIRED] What are the RPO, RTO, availability objective, maintenance window, and disaster-recovery approach?
- [DECISION REQUIRED] How often are backup restores tested, and who accepts the result?
- [DECISION REQUIRED] How are database migrations approved and coordinated with application rollout/rollback?
- [DECISION REQUIRED] What is the deployment promotion and rollback policy from Staging to Production?

## Data-retention and privacy questions

- [DECISION REQUIRED] What legal, regulatory, accreditation, and hospital policies govern survey responses and contact details?
- [DECISION REQUIRED] What retention period applies to responses, answers, comments, follow-up cases, case activity, audit logs, technical logs, exports, report snapshots, notifications, abuse indicators, and backups?
- [DECISION REQUIRED] Is deletion physical, anonymizing, or soft deletion for each category, and how are legal holds handled?
- [DECISION REQUIRED] How is a deletion/anonymization request reconciled with immutable survey history and append-only case/audit history?
- [DECISION REQUIRED] What patient notice and explicit contact consent are displayed in Turkish, Arabic, and English?
- [DECISION REQUIRED] Who may decrypt phone numbers, for which purpose, for how long, and under what step-up authentication?
- [DECISION REQUIRED] Are free-text comments expected to contain health or identifying data, and what minimization/redaction controls apply?
- [DECISION REQUIRED] How are expired exports, report files, and backup copies purged and evidenced?

## Risks for a solo developer

| Risk | Consequence | Architectural recommendation (not yet approved) |
| --- | --- | --- |
| Wide hospital-grade scope | Security, accessibility, analytics, operations, and clinical governance compete for limited capacity. | Enforce phase gates and do not start Phase 2 until Phase 0 and Phase 1 decisions are approved. |
| Authorization complexity | A single missed scope filter can expose cross-department or doctor-related data. | Build one backend policy layer and an explicit negative-authorization test suite early. |
| Reporting before semantic definitions | Different screens and jobs may calculate KPIs differently. | Approve a metric dictionary before implementing aggregates or exports. |
| Worker and delivery reliability | Scheduled reports may be duplicated, missed, or silently fail. | Define idempotent jobs, persisted delivery state, retry limits, and operational alerts. |
| Encryption/key-management complexity | Lost or mishandled keys can expose data or make it unrecoverable. | Perform a focused key-management design review and recovery exercise before production data. |
| Azure operational breadth | Networking, identity, backups, telemetry, and cost control can overwhelm feature delivery. | Use infrastructure review checklists and obtain an independent Azure/security review before production. |
| Insufficient independent review | Solo implementation can normalize blind spots. | Require external review for threat model, RBAC, privacy, migrations, recovery, and production readiness. |
| Multilingual/RTL testing load | Arabic layout and content errors may reach patients. | Establish native-language content approval and RTL E2E/visual testing before pilot. |
| Missing SRS | Architecture traceability may omit functional requirements. | Do not declare the requirements baseline complete until SRS v1.0 is reviewed and traced. |

## Recommendations by delivery gate

All entries in this section are **architectural recommendations**, not approved requirements.

### Critical before coding

1. Obtain and reconcile SRS v1.0; define document precedence and requirement identifiers.
2. Approve the role/permission/data-scope matrix, including doctor-related visibility and multi-department assignments.
3. Resolve the configurable low-rating versus fixed case-trigger rule and define the rating aggregation level.
4. Approve the case state model, activity/audit semantics, and complaint terminology.
5. Approve metric definitions and a feasible Version 1 method for dissatisfaction reasons.
6. Approve patient contact consent, phone-data purpose, access, and retention requirements.
7. Define survey publication/translation approval and QR reassignment governance.
8. Create the Phase 1 data model, API/module boundaries, threat model, and identity/session design before scaffolding.

### Required before production

1. Approve the complete retention, deletion/anonymization, legal-hold, and backup-purge policy.
2. Approve Azure region, network topology, environment isolation, service tiers, RPO, RTO, and availability objectives.
3. Define Entra app registrations, tenant restrictions, lifecycle, Conditional Access, privileged access, and emergency access.
4. Complete security architecture for encryption/key rotation, audit integrity, exports, sessions, abuse controls, and incident response.
5. Validate backup restoration, deployment rollback, migration rollback/forward-fix, and failed-job recovery.
6. Complete accessibility, multilingual content, RTL, authorization, privacy, penetration, load, and operational-readiness testing.
7. Establish monitoring alerts, owners, on-call/escalation paths, runbooks, and cost controls.
8. Obtain independent privacy, security, and Azure production-readiness review.

### Future enhancement

1. One-time visit tokens after HIS integration provides a reliable visit context.
2. Structured dissatisfaction taxonomy or approved natural-language analysis after privacy review.
3. Additional survey question types after versioning and reporting semantics are stable.
4. External connectors consuming versioned outbox contracts for HIS, Microsoft Teams, or other systems.
5. Microservice extraction only when measured scale or organizational ownership justifies it and an ADR is approved.
6. Power BI, named-physician evaluation, mobile apps, and SMS/WhatsApp only through separately approved scope and privacy decisions.

## Audit conclusion

The architecture is suitable as a governed baseline, not yet as a coding-ready or production-ready design. Coding should begin only after the “Critical before coding” decisions are approved and the missing SRS is reconciled. Production requires the additional controls and decisions listed above.
