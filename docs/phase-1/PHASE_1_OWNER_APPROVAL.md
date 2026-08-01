# Phase 1 Project-Owner Approval

## Approval record

- Approval date: 2026-08-01
- Approved branch: `phase-1/system-design`
- Reviewed commit baseline: `8fbbd184b6b7d4fa7970411c860cf3ac132c3bd7` (Phase 1C)
- Final review recommendation: `APPROVE_WITH_NON_BLOCKING_ACTIONS`
- Approval authority: Project owner

## Reviewed Phase 1A artifacts

- `SYSTEM_CONTEXT_AND_CONTAINERS.md`
- `DOMAIN_MODEL_V1.md`
- `DATABASE_ERD_V1.md`
- `MODULE_BOUNDARIES_V1.md`
- `API_BOUNDARIES_V1.md`
- `INTEGRATION_ARCHITECTURE_V1.md`
- `DATA_CLASSIFICATION_V1.md`
- `DESIGN_TRACEABILITY_MATRIX.md`
- `OPEN_DESIGN_QUESTIONS.md`
- `PHASE_1_ACCEPTANCE_CHECKLIST.md`

## Reviewed Phase 1B artifacts

- `WORKFLOW_SEQUENCE_DESIGN_V1.md`
- `THREAT_MODEL_V1.md`
- `IDENTITY_AND_SESSION_SECURITY_V1.md`
- `PUBLIC_SURVEY_ABUSE_PREVENTION_V1.md`
- `DATA_PROTECTION_AND_CRYPTOGRAPHY_V1.md`
- `AUDIT_AND_MONITORING_DESIGN_V1.md`
- `BACKGROUND_JOBS_AND_DELIVERY_V1.md`
- `FAILURE_AND_RECOVERY_SCENARIOS_V1.md`
- `SECURITY_TEST_STRATEGY_V1.md`
- `PHASE_1B_REVIEW_REPORT.md`

## Reviewed Phase 1C artifacts

- `UX_PRINCIPLES_V1.md`
- `INFORMATION_ARCHITECTURE_V1.md`
- `NAVIGATION_AND_ROLE_VIEWS_V1.md`
- `DESIGN_SYSTEM_FOUNDATIONS_V1.md`
- `PATIENT_MOBILE_WIREFRAMES_V1.md`
- `ADMIN_WIREFRAMES_V1.md`
- `DEPARTMENT_MANAGER_WIREFRAMES_V1.md`
- `SENIOR_MANAGEMENT_WIREFRAMES_V1.md`
- `CHIEF_MEDICAL_OFFICER_WIREFRAMES_V1.md`
- `QUALITY_PATIENT_EXPERIENCE_WIREFRAMES_V1.md`
- `RESPONSIVE_BEHAVIOR_V1.md`
- `ACCESSIBILITY_AND_LOCALIZATION_V1.md`
- `INTERACTION_AND_STATE_CATALOG_V1.md`
- `PRINT_AND_EXPORT_LAYOUTS_V1.md`
- `UX_TRACEABILITY_MATRIX.md`
- `PHASE_1C_REVIEW_REPORT.md`
- `PHASE_1_FINAL_REVIEW.md`

The owner also reviewed the governed Phase 0 requirements/security/privacy contracts, root governance registers, and `SRS_TRACEABILITY_RECONCILIATION.md`.

## Approved owner decisions

### DQ-013 - Visual identity direction

Version 1 uses a modern, clean, corporate healthcare direction. Use the official Medar logo when an approved source asset is supplied; white and calm blue-based healthcare surfaces guide the initial presentation; semantic tokens carry values into components; contrast remains accessible; color is never the sole meaning cue. Patient screens are calm, trustworthy, uncluttered and readable. Dashboard screens are institutional and professional without excessive decoration.

### DQ-014 - Patient survey presentation model

The hybrid model is approved: a brief language/introduction stage; one compact scrolling page containing six rating questions; inline structured dissatisfaction reasons and mandatory free-text explanation when any rating is 3 or below; inline optional contact/telephone fields only when selected; one submission action; and a dedicated localized success result. Version 1 does not use one-question-per-page. The design must preserve the approximately one-minute normal flow, visible conditional requirements, keyboard/screen-reader operation, Arabic RTL, large text, slow-network behavior, recovery, and normally invisible CAPTCHA.

### DQ-015 - Dashboard and report presentation

GM/Senior Management views are summary-first and decision-oriented; DM/QPE views are operational and workflow-oriented; CMO views are clinical-quality and authorized doctor-service-case oriented; Super Admin views are configuration/governance oriented. Moderate table density is the default. Desktop uses a persistent role-aware sidebar where space permits; smaller views adapt navigation and cards/tables. Executive views minimize patient-level detail, operational views clearly show scope and filters, and print/export uses a formal simplified institutional layout with period, generation time, filters, authorized scope, confidentiality and page numbering. Standard exports contain no phone representation.

## Remaining production and pilot gates

All remain open: DEC-017 through DEC-021, DEC-023, and DEC-025 through DEC-032. They cover production identity/session and break-glass; recipients/schedules; Worker retry/recovery; export/artifact controls; retention/legal hold/disposition; phone cryptography/key lifecycle; QR/abuse/CAPTCHA controls; Azure placement/network/resilience/operations; translation/RTL/accessibility/print approval; and pilot scope/criteria. DQ-003 through DQ-008 and DQ-011/DQ-012 retain their corresponding `REQUIRED_BEFORE_PRODUCTION` dependencies. Synthetic data remains mandatory until formal privacy/legal approval permits otherwise.

## Remaining non-blocking items

- DQ-001 complaint-classification permission, before its Phase 6 action.
- DQ-002 historical display-context fields, before Phase 5 snapshot implementation.
- DQ-010 manual report-rerun permission, before the Phase 9 action.
- Approved official Medar logo source and usage package.
- Exact brand hex values, approved hospital photography, and final typography/fallbacks.
- Optional compact staff-table density as a later refinement.

These items do not block Phase 2 project setup.

## Deferred post-Version-1 scope

HIS and other live connectors, Power BI, SMS/WhatsApp, per-visit tokens, native mobile applications, AI comment analysis, named-physician evaluation, Department Manager survey editing, true participation rate without an authoritative denominator, automatic browser-language detection, and Microservices remain outside Version 1. No deferred feature is approved by this closure.

## Entry conditions for Phase 2

1. Work remains on `phase-1/system-design` until the owner chooses a later Git integration action; this approval performs no commit, push or merge.
2. Phase 2 may establish only the approved pnpm monorepo toolchain and the explicit Next.js web, standalone modular NestJS API, Worker, PostgreSQL/Prisma foundations documented by Phase 1.
3. The Modular Monolith, module ownership, backend authorization, privacy, audit, outbox, multilingual/RTL, accessibility and testing boundaries remain binding.
4. Only synthetic data may be used until the production privacy/legal gate is approved.
5. Production/pilot values must not be invented or treated as closed.
6. Phase 2 has not started through this approval task; starting it requires a separate implementation task.

## Explicit approval statement

**PHASE 1 APPROVED — READY FOR PROJECT SETUP**
