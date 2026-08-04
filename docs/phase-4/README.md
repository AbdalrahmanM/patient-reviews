# Phase 4A — Survey Definition and Versioning Core

Phase 4A implements the governed survey-definition aggregate inside the Modular Monolith. It includes templates, immutable versions, TR/AR/EN managed content, ordered rating/free-text/single-choice questions, the approved low-rating comment policy, readiness validation, publication, backend authorization, audit evidence, and integration-outbox evidence.

This checkpoint does **not** implement QR sources or activation, public survey rendering/submission, responses, cases, reporting, notifications, patient contact data, retention behavior, external connectors, or production deployment.

The implementation follows the preserved architecture source, approved SRS and Phase 1 designs. Production native-language approval, fallback decisions, and final RTL review remain open under DEC-031. Readiness requiring complete declared Version 1 content in Turkish, Arabic, and English does not close DEC-031.

## Evidence

- Domain: `apps/api/src/surveys/`
- Persistence: `packages/database/src/survey.repository.ts`
- Contracts: `packages/types/src/survey.ts`
- Schema/migration: `prisma/schema.prisma` and `prisma/migrations/20260804120000_phase_4a_survey_domain/`
- Tests: domain, HTTP, and PostgreSQL integration suites described in `PHASE_4A_TEST_MATRIX.md`

No package, seed, production configuration, credential, or patient data was added.
