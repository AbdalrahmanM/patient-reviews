# Phase 1A - System Design Foundations

## Status and authority

- Status: **PHASE 1 IN PROGRESS - SYSTEM DESIGN FOUNDATIONS**
- Scope: architecture, domain model, logical relational design, module boundaries, API boundaries, integration seams, data classification, traceability, and acceptance criteria.
- Implementation status: documentation only; no Phase 2 scaffolding or runtime code is authorized.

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

Phase 1A does not complete Phase 1. The source also requires Phase 1B/1C work such as detailed QR and survey-versioning flows, a threat model, identity/session design, and interface wireframes. Those later deliverables remain governed by `PHASE_1_ACCEPTANCE_CHECKLIST.md`.
