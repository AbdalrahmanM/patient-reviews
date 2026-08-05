# Phase 4 — Survey Domain

Phase 4A implements the governed survey-definition aggregate inside the Modular Monolith. It includes templates, immutable versions, TR/AR/EN managed content, ordered rating/free-text/single-choice questions, the approved low-rating comment policy, readiness validation, publication, backend authorization, audit evidence, and integration-outbox evidence.

Phase 4B adds QR-source identity and lifecycle, effective-dated immutable published-version bindings, constrained context attribution, public-reference rotation, published-version withdrawal, privacy-safe localized public manifests, and authenticated SVG/PNG artifacts.

Phase 4C1 adds protected localized survey/QR administration, draft and translation/question/policy editing, readiness/publication/version-history UX, QR artifact/lifecycle UX, a multilingual public read-only renderer, and an isolated synthetic PostgreSQL 18.3 demonstration harness. It uses the real Phase 4A/4B APIs and existing authentication/session boundaries.

This checkpoint does **not** implement patient response capture or persistence, answer submission, public mutation, cases, reporting, analytics, notifications, patient contact data, organization CRUD, final patient/staff UX, external connectors, production content/sources, or deployment.

The implementation follows the preserved architecture source, approved SRS and Phase 1 designs. Production native-language approval, fallback decisions, and final RTL review remain open under DEC-031. Readiness requiring complete declared Version 1 content in Turkish, Arabic, and English does not close DEC-031.

## Evidence

- Domain: `apps/api/src/surveys/`
- Persistence: `packages/database/src/survey.repository.ts`
- Contracts: `packages/types/src/survey.ts`
- Schema/migration: `prisma/schema.prisma` and `prisma/migrations/20260804120000_phase_4a_survey_domain/`
- Tests: domain, HTTP, and PostgreSQL integration suites described in `PHASE_4A_TEST_MATRIX.md`
- Phase 4B evidence: the QR source, publication, resolution, artifact, migration, security, API, test-matrix, and review documents in this directory
- Phase 4C1 evidence: the UX, demo, test-matrix, and review documents in this directory and the localized web routes under `apps/web/app`

No seed, production configuration, credential, real identity, patient data, response model, or submission endpoint was added.
