# Architecture Audit

## Document control

- Project: Medar Patient Experience Platform
- Audited source: `docs/source/Technical_Architecture_Implementation_Plan.docx`, Version 1.0, dated August 1, 2026
- Audit date: August 2, 2026
- Scope: architecture/documentation baseline and Phase 2A implementation-foundation conformance
- Status: Phase 0 findings reconciled; Phase 1 approved; Phase 2A foundation conforms; production findings remain open

> Status update (2026-08-01): this audit preserves the findings that existed before the final Phase 0 approvals. All former coding blockers are resolved in the approved SRS and specialist Version 1 contracts. Production/pilot findings remain open in `docs/OPEN_QUESTIONS.md`; historical wording below must not be used to reopen an approved decision.

> Phase 1A update (2026-08-01): `docs/phase-1/` documents context/container/trust boundaries, aggregate and logical relational design, module/API ownership, transactional integration and audit outboxes, data classification, design traceability, and the acceptance gate. This closed the Phase 1A documentation portions of the prior design recommendations without claiming implementation or production readiness. No approved Phase 0 decision was reopened and no new blocker before Phase 2 was introduced.

> Phase 1B update (2026-08-01): detailed workflows, a formal threat register, exact authorization order, session/abuse/cryptography/audit/monitoring designs, recoverable Worker delivery, forty failure scenarios, and planned security evidence now address the logical-design portions of the audit's threat-model, authorization, identity/session, public-abuse, encryption, audit-integrity, export, Worker, and observability gaps. Production configuration, operational ownership, independent review, and Phase 1C interface/wireframe work remain open; no production finding is closed by this update.

> Phase 2A update (2026-08-02): the repository now implements only the approved pnpm Modular Monolith and toolchain foundation: separate Next.js web, NestJS API, and non-HTTP NestJS Worker compositions; private shared packages; a model-free Prisma/PostgreSQL adapter boundary; local PostgreSQL; strict quality gates; tests; and non-deploying CI. This is implementation evidence for R-001 through R-005 and R-036 plus localization/security foundations; it does not implement or approve any business or production capability, and all production/pilot findings remain open.

> Phase 3A update (2026-08-02): the repository implements the approved identity/authorization core and audit persistence described in `docs/phase-3/`: canonical RBAC, effective typed scopes, explicit deny, independent doctor eligibility, authentication-strength decisions, central NestJS enforcement, and transactional append-only audit/outbox evidence. This closes the implementation portion of the audit's baseline authorization-semantics and audit-integrity findings for Phase 3A only. Entra validation, production sessions/step-up, typed scope foreign keys to future owner tables, Azure operations, retention, and other production findings remain open.

> Phase 3B1 update (2026-08-02): the repository now implements a typed single-tenant Entra OIDC boundary, PKCE S256 and single-use authorization transactions, strict issuer/audience/signature/lifetime/tenant/object/nonce validation, immutable-key JIT without grants, opaque hashed server sessions with rotation/revocation and local/link-state revalidation, synchronizer CSRF, and transactional authentication audit/outbox evidence. This closes the implementation-core portion of the audit's identity/session and CSRF findings only. Real Entra registration, Conditional Access/MFA frequency, full step-up, concurrent-session rules, final production durations/cookies, Azure operations, retention, and independent production review remain open under DEC-017 and the other recorded decisions.

> Phase 4A update (2026-08-04): the repository implements the survey-definition/versioning aggregate, typed TR/AR/EN content, approved question types and low-rating comment policy, immutable publication lifecycle, readiness validation, protected administration endpoints, and atomic audit/outbox evidence. This supplies implementation evidence for R-017 through R-019 and the definition portion of R-047 only. QR, public responses, cases, retention, production translation approval under DEC-031, Azure operations, and production readiness remain open.

> Phase 4C1 update (2026-08-04): the repository adds Next.js interfaces over the approved Phase 4A/4B contracts and a disposable local demonstration harness. Frontend, API, and persistence boundaries remain explicit; `apps/web` imports no database package, backend authorization remains authoritative, and no response/submission domain or authentication bypass exists. This adds implementation evidence for the interface portions of R-002, R-015 through R-019, R-043, R-044, R-047, and R-050 without closing DEC-031 or any production/pilot finding.

> Phase 4C2 update (2026-08-06): formal review at `aaef2e24e39c11bd68c5968670dc8bbf9900b620` confirms the Phase 4A survey aggregate, Phase 4B QR-distribution boundary, and Phase 4C1 interfaces remain within the Modular Monolith. All six migrations and current gates pass on fresh PostgreSQL 18.3. The owner-approved disabled submit affordance has no submission API or persistence; the Responses boundary remains Phase 5. This is implementation-closure evidence, not owner or production approval.

> Phase 4 owner approval (2026-08-06): the project owner approved the reviewed Phase 4 implementation at `aaef2e24e39c11bd68c5968670dc8bbf9900b620` and authorized transition to the separately governed Response Domain implementation workstream. The approval does not add response behavior, alter architecture, close DEC-031 or other production findings, or authorize staging or production deployment.

> Phase 5 closure (2026-08-09): the Modular Monolith now contains API-owned anonymous response capture and follow-up Case boundaries, database-owned immutable response/answer and transactional Case/audit/outbox persistence, a separate optional daily-alert Worker foundation, and a protected Next.js Case operations UI. Case creation is synchronous with accepted low-rating responses; backend authorization remains permission-, scope-, explicit-deny-, and doctor-data-aware. The owner accepts this implementation boundary as complete for controlled-pilot deployment preparation. DEC-032, privacy/legal/content approval, secured deployment, target-environment smoke verification, and all production findings remain open; this is not deployment or real-data approval.

## Phase 0 reconciliation

| Audit finding | Resolution |
| --- | --- |
| A-01 | DEC-006 uses one <=3 reason-and-case trigger. |
| A-02 | DEC-007 creates one case per response and uses its lowest rating; DEC-014 defines aggregate grains. |
| A-03 | DEC-008 requires both 4 words and 20 normalized characters with the approved Unicode rules. |
| A-04 | DEC-002 defines five roles in one shared dashboard; Senior Management is a grouping. |
| A-05 | DEC-012 limits Version 1 to doctor-service experience by authorized scope and excludes named physicians. |
| A-06 | DEC-009/DEC-010 make publication and QR relinking prospective and preserve immutable historical context. |
| A-07 | DEC-015 adds a patient-facing versioned structured reason question; AI remains excluded. |
| A-08 | Referential integrity is separated from retention; DEC-021 remains a production gate. |
| A-09 | Logical scope filtering is approved; exact production recipients/schedule remain DEC-018. |
| A-10 | Concrete production ingress/network topology remains DEC-027. |
| A-11 | Business transactions atomically append integration outbox records; detailed Phase 1 contracts remain design work. |
| A-12 | DEC-011 separates FollowUpCase from formal complaint classification and approves the lifecycle. |

The coding-critical recommendations in this audit are satisfied. Phase 0 is approved for system design, not production deployment.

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

## Decision disposition

The SRS/precedence, authorization, scope/assignment, rating/case, validation, survey/QR lifecycle, contact/privacy logical model, metrics, structured reasons, JIT identity, and audit contract findings are resolved by DEC-001 through DEC-016, DEC-022, and DEC-024 as applicable.

The remaining production/pilot decisions are DEC-017 through DEC-021, DEC-023, and DEC-025 through DEC-032. They cover production identity/session controls, delivery/jobs, exports, retention, cryptographic operations, public-code/abuse values, Azure/network/resilience, operational ownership, report artifacts, language/RTL approval, and pilot criteria. See `docs/OPEN_QUESTIONS.md`.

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

- `[DECISION REQUIRED: DEC-026]` Azure region/residency, environment placement/isolation, service tiers, scaling, concurrency, and budget.
- `[DECISION REQUIRED: DEC-027]` Front Door/origin ingress, private endpoints, DNS/certificates, database networking, and permitted egress.
- `[DECISION REQUIRED: DEC-028]` RPO, RTO, availability, maintenance/recovery approach, backup policy, restore testing, and acceptance owner.
- `[DECISION REQUIRED: DEC-029]` Migration coordination, deployment promotion/approval, rollback, incident ownership, and support RACI.

## Data-retention and privacy questions

DEC-013 and DEC-022 approve the logical records, contact purpose/evidence, phone-access conditions, withdrawal behavior, provisional legal framework, and synthetic-data-only restriction.

- `[DECISION REQUIRED: DEC-021]` Category-specific retention, deletion/anonymization/destruction, legal hold, backups, purge evidence, and responsible owner.
- `[DECISION REQUIRED: DEC-020]` Expiring export/download controls and secure disposal.
- `[DECISION REQUIRED: DEC-023]` Production cryptographic/key lifecycle and recovery.
- `[DECISION REQUIRED: DEC-025]` Abuse-indicator retention and privacy-reviewed CAPTCHA/cookie parameters.
- `[DECISION REQUIRED: DEC-030]` Report-snapshot/artifact expiry and regeneration.
- `[DECISION REQUIRED: DEC-031]` Final approved Turkish, Arabic, and English patient-facing notice wording and RTL quality evidence.

## Phase 3B2 implementation checkpoint

The approved Modular Monolith now contains a dedicated API-owned step-up transaction and session-freshness boundary. It preserves frontend/API/database separation, central backend authorization, transactional audit/outbox writes, restrictive persistence, and synthetic-only identity testing. No new runtime, service boundary, external connector, cloud resource, or technology-stack change was introduced.

## Phase 3C1 implementation checkpoint

The Modular Monolith now contains an API-owned identity-administration application boundary and a database-owned transactional persistence boundary. Global permission and scope checks, `STEP_UP_VERIFIED`, CSRF, strict DTO allowlists, explicit deny, independent doctor eligibility, authorization freshness, session invalidation, optimistic concurrency, and the final-`SUPER_ADMIN` invariant remain server-authoritative. Canonical RBAC mappings remain read-only. The additive migration adds only administration versions, constraints, and keyset/access-path indexes. No frontend Admin UX, runtime, service boundary, external connector, cloud resource, dependency, or technology-stack change was introduced.

Production Conditional Access/authentication-context configuration, break-glass, real Entra values, final session policy, and operational revocation procedures remain `[DECISION REQUIRED: DEC-017]` and are not inferred from the implementation.

## Phase 3C2 implementation checkpoint

The shared Next.js staff application now contains a localized, accessible identity-administration presentation boundary over the approved NestJS API. It runtime-validates privacy-minimized contracts, obtains fresh synchronizer CSRF for unsafe requests, never asserts identity/role/strength, never imports database types, never persists tokens or mutation payloads, and never replays a mutation after step-up. Canonical role-permission mappings remain read-only; effective access remains backend-calculated. The Modular Monolith, application boundaries, technology stack, and deployment topology are unchanged.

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

### Critical before coding - satisfied by final Phase 0 approvals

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
2. Additional dissatisfaction taxonomy capabilities beyond the approved patient-facing Version 1 structured-reason question.
3. Additional survey question types after versioning and reporting semantics are stable.
4. External connectors consuming versioned outbox contracts for HIS, Microsoft Teams, or other systems.
5. Microservice extraction only when measured scale or organizational ownership justifies it and an ADR is approved.
6. Power BI, named-physician evaluation, mobile apps, and SMS/WhatsApp only through separately approved scope and privacy decisions.

## Audit conclusion

The architecture and approved SRS are suitable as the governed Phase 0 baseline and are ready for Phase 1 system design. They are not production-ready. Production still requires the open controls and decisions listed in `docs/OPEN_QUESTIONS.md` and the production section above.

## Phase 4B implementation checkpoint

The Modular Monolith now contains an API-owned QR-source/public-distribution boundary and database-owned lifecycle/binding persistence. It reuses central Phase 3 authorization and shared audit/outbox transactions, binds only immutable published versions, and exposes one read-only privacy-minimized public manifest. QR generation is an on-demand adapter over a server-built URL. No app imports another app, no package imports an app, the web remains database-independent, and no runtime, Microservice, Worker job, organization CRUD, patient response, or deployment topology was added.

Production public-code entropy/collision policy and gateway abuse controls remain DEC-025; final translations/RTL approval remains DEC-031. The implementation's 256-bit generator is a conservative technical control, not closure of either owner decision.
