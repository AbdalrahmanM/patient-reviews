# Project Status

## Current state

- Project: Medar Patient Experience Platform
- Date: August 1, 2026
- Current phase: Phase 0 — Requirements Baseline
- Phase status: Documentation drafts complete; project-owner review required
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
- Recorded the source SHA-256 as `950EA072969C72A87FA8E192955B28B5CBC10C8A382B54DAB66F36C9359EB333` for preservation verification.

## Gate to Phase 1

Phase 0 must not be treated as approved merely because the files exist.

- [DECISION REQUIRED] Provide/reconcile SRS v1.0.
- [DECISION REQUIRED] Close the “Critical before coding” questions in `docs/OPEN_QUESTIONS.md`.
- [DECISION REQUIRED] Project owner approves the scope, roles/RBAC, survey rules, reporting semantics, security/privacy baseline, retention direction, and acceptance criteria.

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
- Detailed RBAC/data-scope semantics are unapproved.
- Low-rating and negative-case rules require reconciliation.
- Reporting formulas and dissatisfaction-reason method are unapproved.
- Consent, retention, identity, Azure region/topology, RPO, and RTO are unapproved.
