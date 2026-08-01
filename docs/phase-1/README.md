# Phase 1 - System Design

## Status and authority

- Status: **PHASE 1 APPROVED — READY FOR PROJECT SETUP**
- Scope: Phase 1A architecture/domain/API foundations, Phase 1B security/workflow design, and Phase 1C UX architecture, role wireframes, responsive/accessibility/localization, state, print/export, and final review.
- Implementation status: documentation only; Phase 2 has not started. The approval permits later Phase 2 repository/toolchain foundations only within the approved design.

The precedence order is: dated approved owner decisions; the approved SRS Version 1; approved ADRs within their technical scope when consistent with the SRS; the preserved architecture DOCX; then derived matrices, audits, and explanatory documents. A contradiction is never resolved silently.

## Classification of statements

- **Source requirement**: binding behavior from an authoritative source.
- **Approved decision**: binding owner decision recorded in `docs/DECISION_LOG.md`.
- **Recommendation**: Phase 1 engineering guidance requiring approval only when it changes an approved contract.
- **[DECISION REQUIRED]**: unresolved owner choice. Production-only questions do not block this logical baseline unless explicitly classified as `BLOCKER_BEFORE_PHASE_2`.

## Deliverables

| Artifact | Design responsibility |
| --- | --- |
| `SYSTEM_CONTEXT_AND_CONTAINERS.md` | Actors, containers, data services, external services, and trust boundaries |
| `DOMAIN_MODEL_V1.md` | Domain concepts, aggregate ownership, invariants, lifecycle, sensitivity, and audit |
| `DATABASE_ERD_V1.md` | Logical relational model, constraints, historical context, and query/index guidance |
| `MODULE_BOUNDARIES_V1.md` | Modular-monolith ownership, dependencies, commands, queries, events, and transactions |
| `API_BOUNDARIES_V1.md` | Public, staff, Worker, and future-integration operation contracts |
| `INTEGRATION_ARCHITECTURE_V1.md` | Transactional outbox, safe event envelope, delivery, compatibility, and future seams |
| `DATA_CLASSIFICATION_V1.md` | Data classes and handling controls |
| `DESIGN_TRACEABILITY_MATRIX.md` | Complete SRS-to-design and planned-test mapping |
| `OPEN_DESIGN_QUESTIONS.md` | Genuine design, production, refinement, and post-Version-1 questions |
| `PHASE_1_ACCEPTANCE_CHECKLIST.md` | Objective Phase 1A, 1B, and 1C acceptance gates |
| `WORKFLOW_SEQUENCE_DESIGN_V1.md` | 105 public, administration, identity, case, sensitive-data, report, and audit workflows |
| `THREAT_MODEL_V1.md` | STRIDE, privacy, abuse, authorization, assets, boundaries, risks, and controls |
| `IDENTITY_AND_SESSION_SECURITY_V1.md` | Entra/JIT/session lifecycle and exact backend authorization order |
| `PUBLIC_SURVEY_ABUSE_PREVENTION_V1.md` | Layered minimized abuse signals and risk classifications |
| `DATA_PROTECTION_AND_CRYPTOGRAPHY_V1.md` | Logical phone-encryption, key, report/export, backup, and environment controls |
| `AUDIT_AND_MONITORING_DESIGN_V1.md` | Audit/activity/telemetry/alert/outbox separation and action catalog |
| `BACKGROUND_JOBS_AND_DELIVERY_V1.md` | Report scheduling, leases, snapshots, artifacts, retries, and recovery |
| `FAILURE_AND_RECOVERY_SCENARIOS_V1.md` | Forty consistency-first failure and recovery scenarios |
| `SECURITY_TEST_STRATEGY_V1.md` | Planned security evidence mapped to requirements, threats, workflows, modules, and phases |
| `PHASE_1B_REVIEW_REPORT.md` | Consolidated Phase 1B completeness, risk, questions, and readiness review |
| `UX_PRINCIPLES_V1.md` | Version 1 UX rules and validation methods |
| `INFORMATION_ARCHITECTURE_V1.md` | Public, staff and Admin hierarchy, role/page and content ownership |
| `NAVIGATION_AND_ROLE_VIEWS_V1.md` | Responsive shared-dashboard navigation and authorization boundaries |
| `DESIGN_SYSTEM_FOUNDATIONS_V1.md` | Non-code semantic tokens, components and RTL/accessibility foundations |
| `PATIENT_MOBILE_WIREFRAMES_V1.md` | Forty-five patient screens/states and recommended hybrid flow |
| `ADMIN_WIREFRAMES_V1.md` | Super Admin organization, surveys, QR, access, audit and settings views |
| `DEPARTMENT_MANAGER_WIREFRAMES_V1.md` | Assigned-scope response, case, phone, print/export and report views |
| `SENIOR_MANAGEMENT_WIREFRAMES_V1.md` | Decision-oriented KPI, comparison, report and export views |
| `CHIEF_MEDICAL_OFFICER_WIREFRAMES_V1.md` | Eligible medical/doctor-service views without named physicians |
| `QUALITY_PATIENT_EXPERIENCE_WIREFRAMES_V1.md` | Authorized non-doctor follow-up and report views |
| `RESPONSIVE_BEHAVIOR_V1.md` | Viewport, reflow, zoom, touch and slow-network behavior |
| `ACCESSIBILITY_AND_LOCALIZATION_V1.md` | WCAG 2.2 AA target and TR/AR/EN/RTL acceptance checks |
| `INTERACTION_AND_STATE_CATALOG_V1.md` | Forty-three reusable interaction/error/security states |
| `PRINT_AND_EXPORT_LAYOUTS_V1.md` | Scope/masking-safe print, Excel and PDF contracts |
| `UX_TRACEABILITY_MATRIX.md` | SRS-to-screen/API/workflow/threat/state/test mapping |
| `PHASE_1C_REVIEW_REPORT.md` | Phase 1C completeness and readiness assessment |
| `PHASE_1_FINAL_REVIEW.md` | Combined Phase 1A/1B/1C approval recommendation |
| `SRS_TRACEABILITY_RECONCILIATION.md` | Reproducible reconciliation of the authoritative 171 requirements and the erroneous 165 count |
| `PHASE_1_OWNER_APPROVAL.md` | Formal project-owner approval, residual gates and Phase 2 entry conditions |

## Baseline invariants

1. The product is a pnpm Modular Monolith with one Next.js web application, a standalone modular NestJS API, a separate Worker, and PostgreSQL/Prisma in later phases.
2. Patient access is public and unauthenticated; staff access uses Microsoft Entra ID and backend authorization.
3. Protected access requires permission, an active assignment, authorized scope, doctor-data eligibility when applicable, and no explicit deny.
4. Published survey versions and historical response context are immutable.
5. A qualifying response creates exactly one follow-up case atomically; its lowest triggering rating determines priority and every trigger answer remains linked.
6. Contact evidence is separate from encrypted phone storage; plaintext phone numbers are never persisted.
7. Case activity, audit events, technical telemetry, integration outbox events, and audit outbox delivery records are distinct.
8. Future HIS, Teams, Power BI, SMS/WhatsApp, and visit-token integrations are seams only and remain outside Version 1.
9. Only synthetic data may be used until formal hospital privacy/legal approval.

## Phase boundary

Phase 1A, 1B and 1C design documentation is complete and was approved by the project owner on 2026-08-01 with the remaining non-blocking actions and production/pilot gates preserved. The SRS inventory is reconciled at 171 requirements across 23 families. Phase 2 has not started; it may establish only the approved repository toolchain and implementation foundations, using synthetic data until the privacy/legal production gate is satisfied.
