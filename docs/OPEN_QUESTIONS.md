# Open Questions

## Status

All entries below require explicit project-owner approval. The list consolidates unresolved items found while auditing the primary architecture source.

| ID | Priority | Area | Question |
| --- | --- | --- | --- |
| OQ-001 | Critical before coding | Source governance | **[DECISION REQUIRED]** Where is SRS v1.0, and what is the precedence order among the SRS, architecture source, approved ADRs, decision log, and later owner instructions? |
| OQ-002 | Critical before coding | Roles | **[DECISION REQUIRED]** Are Admin and Super Admin the same canonical role, and is Senior Management a role or only a dashboard grouping? |
| OQ-003 | Critical before coding | Roles | **[DECISION REQUIRED]** Which dashboard and navigation apply to Quality / Patient Experience? |
| OQ-004 | Critical before coding | Authorization | **[DECISION REQUIRED]** What are the stable permission identifiers and exact grants/denials for every role and case action? |
| OQ-005 | Critical before coding | Authorization | **[DECISION REQUIRED]** How do department, unit, floor, location, survey category, case, report, and doctor-related scopes inherit and intersect? |
| OQ-006 | Critical before coding | Authorization | **[DECISION REQUIRED]** May a user hold multiple roles/scopes, and how are conflicts, temporary access, and explicit denials resolved? |
| OQ-007 | Critical before coding | Surveys | **[DECISION REQUIRED]** Is the configurable low-rating threshold separate from the fixed 3-or-below follow-up-case trigger, or should one rule control both? |
| OQ-008 | Critical before coding | Surveys | **[DECISION REQUIRED]** Is “lowest rating” calculated per question, response, category, survey, or another unit? |
| OQ-009 | Critical before coding | Surveys | **[DECISION REQUIRED]** Are four words and 20 characters both required, are they approved defaults, and how are words/whitespace counted in Turkish, Arabic, and English? |
| OQ-010 | Critical before coding | Survey lifecycle | **[DECISION REQUIRED]** Who approves translations and publication, and what are the rules for activation, rollback, withdrawal, reactivation, and concurrent drafts? |
| OQ-011 | Critical before coding | QR sources | **[DECISION REQUIRED]** What audit, approval, effective-date history, rotation, and physical-label controls apply when a QR source is deactivated or relinked? |
| OQ-012 | Critical before coding | Cases | **[DECISION REQUIRED]** Are “negative case” and “complaint” the same entity, and what statuses/transitions, closure, reopen, escalation, and SLA rules apply? |
| OQ-013 | Critical before coding | Doctor surveys | **[DECISION REQUIRED]** What does a doctor evaluation measure in Version 1 without identifying or evaluating a named physician? |
| OQ-014 | Critical before coding | Contact/privacy | **[DECISION REQUIRED]** What multilingual notice and consent authorize contact, and what are the phone validation, use, access, verification, withdrawal, and deletion rules? |
| OQ-015 | Critical before coding | Reporting | **[DECISION REQUIRED]** What is the approved metric dictionary for averages, percentages, satisfaction score, low-rating rate, closure rate, resolution time, trends, and comparisons? |
| OQ-016 | Critical before coding | Reporting | **[DECISION REQUIRED]** How will Version 1 determine “most common reasons for dissatisfaction” without AI analysis or a defined structured reason taxonomy? |
| OQ-017 | Critical before coding | Identity | **[DECISION REQUIRED]** What Entra tenant, app registrations, claims, provisioning/deprovisioning, group/role mapping, and non-production authentication approach apply? |
| OQ-018 | Required before production | Identity | **[DECISION REQUIRED]** What Conditional Access, MFA, session lifetime, revocation, privileged-role activation, and break-glass policies apply? |
| OQ-019 | Required before production | Notifications | **[DECISION REQUIRED]** Who receives each daily/monthly notification, at what local time and time zone, and through which email service/sender? |
| OQ-020 | Required before production | Jobs | **[DECISION REQUIRED]** What are retry, backoff, idempotency, missed-run recovery, alerting, and escalation rules for reports and notifications? |
| OQ-021 | Required before production | Exports | **[DECISION REQUIRED]** What defines a large export, and what limits, step-up, asynchronous generation, expiry, watermarking, and download audit controls apply? |
| OQ-022 | Required before production | Retention | **[DECISION REQUIRED]** What retention, anonymization/deletion, archival, legal-hold, and purge evidence applies to every category in `phase-0/DATA_RETENTION.md`? |
| OQ-023 | Required before production | Privacy | **[DECISION REQUIRED]** Which hospital, legal, regulatory, accreditation, and contractual privacy requirements govern this platform? |
| OQ-024 | Required before production | Encryption | **[DECISION REQUIRED]** What phone-encryption algorithm, envelope/key versioning, rotation, re-encryption, recovery, and break-glass design is approved? |
| OQ-025 | Required before production | Audit | **[DECISION REQUIRED]** What audit schema, tamper protection, clock source, access, retention, alerting, review, and export rules apply? |
| OQ-026 | Required before production | Abuse prevention | **[DECISION REQUIRED]** What QR-token entropy, rate limits, idempotency/duplicate windows, minimum completion time, suspicion rules, CAPTCHA provider, and cookie lifetime apply? |
| OQ-027 | Required before production | Azure | **[DECISION REQUIRED]** Which Azure region(s), subscriptions/resource groups, Container Apps environments, service tiers, and cost budgets apply? |
| OQ-028 | Required before production | Networking | **[DECISION REQUIRED]** What exact Front Door, Container Apps ingress, private endpoint, database, DNS, certificate, and outbound network topology is approved? |
| OQ-029 | Required before production | Resilience | **[DECISION REQUIRED]** What RPO, RTO, availability objective, backup retention, restore-test frequency, and disaster-recovery scope apply? |
| OQ-030 | Required before production | Operations | **[DECISION REQUIRED]** Who owns alerts, incidents, security response, on-call/escalation, deployment approval, rollback, and production support? |
| OQ-031 | Required before production | Reports | **[DECISION REQUIRED]** What report-snapshot format, immutability, regeneration, storage, expiry, and retention rules apply? |
| OQ-032 | Required before production | Content | **[DECISION REQUIRED]** Who approves Turkish, Arabic, and English patient content, and what fallback and RTL quality gates apply? |
| OQ-033 | Pilot | Pilot | **[DECISION REQUIRED]** Which two or three locations participate, for how long, with which users, measurable success criteria, and go/no-go owner? |

## Closure rule

An item closes only when the project owner records a dated decision in `docs/DECISION_LOG.md` or approves an ADR that resolves it. Implementation discussion alone does not close an item.
