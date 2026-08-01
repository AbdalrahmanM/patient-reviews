# Project Status

## Current state

- Project: Medar Patient Experience Platform
- Date: August 1, 2026
- Current phase: Phase 0 — Requirements Baseline
- Phase status: Owner decision packet and SRS draft complete; 15 canonical decisions remain blockers before coding
- Repository: Git initialized; documentation-only baseline
- Application code: None
- Dependencies installed: None
- Cloud resources created: None

## Completed in this baseline

- Preserved the primary DOCX unchanged in `docs/source/`.
- Created a readable Markdown transcription of the complete architecture source.
- Audited strengths, ambiguities, contradictions, structural issues, security/privacy/deployment gaps, solo-developer risks, and recommendations.
- Created the eight Phase 0 draft documents named by the source.
- Created repository instructions, open-question tracking, decision log, traceability matrix, status, changelog, and ADR guidance.
- Consolidated 33 original open questions and all Phase 0 decision markers into 33 canonical decisions, including one deduplicated role/dashboard topic and one post-Version 1 scope record.
- Recorded 32 project-owner decisions, drafted the Version 1 SRS, and normalized roles and granular permissions.
- Recorded the source SHA-256 as `950EA072969C72A87FA8E192955B28B5CBC10C8A382B54DAB66F36C9359EB333` for preservation verification.

## Gate to Phase 1

Phase 0 must not be treated as approved merely because the files exist.

- `[DECISION REQUIRED: DEC-001]` Approve/reconcile `docs/phase-0/SRS_V1_DRAFT.md` and document precedence.
- Close the 15 `BLOCKER_BEFORE_CODING` decisions listed in `docs/phase-0/OWNER_DECISION_PACKET.md`.
- Project owner approves the resulting scope, RBAC/data-scope policy, survey/QR/case lifecycles, reporting semantics, privacy/identity/audit logical model, and acceptance criteria.

## Next source-defined work after approval

Phase 1 — System Design:

- Architecture diagram.
- Database ERD.
- API boundaries.
- QR flow.
- Survey-versioning design.
- Threat model.
- Wireframes for patient, admin, department manager, and senior management interfaces.

No Phase 2 project setup should start until the relevant Phase 0 and Phase 1 gates are approved.

## Current blockers and risks

- Referenced SRS v1.0 is not present in the repository.
- Granular RBAC/data-scope and multi-role semantics are unapproved.
- The <=3 reason/case trigger and 3/2/1 priority are approved; multi-answer priority basis and reason-length semantics remain open.
- Reporting formulas and dissatisfaction-reason method are unapproved.
- Contact consent evidence, governing privacy obligations, logical identity, case lifecycle, and audit schema are coding blockers.
- Retention schedules, production identity controls, Azure region/topology, RPO/RTO, and operational ownership remain production gates rather than coding blockers by default.
