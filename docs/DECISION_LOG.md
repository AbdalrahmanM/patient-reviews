# Decision Log

## Purpose

This log records governed architecture baselines and future project-owner decisions. “Baseline” entries restate the primary source and current task mandate; they are not new recommendations.

| ID | Date | Decision | Status | Authority | Notes |
| --- | --- | --- | --- | --- | --- |
| DL-001 | 2026-08-01 | Use a Modular Monolith and do not begin with Microservices. | Baseline (governed) | Source §1; repository mandate | Microservices require an approved ADR. |
| DL-002 | 2026-08-01 | Use a pnpm monorepo with a Next.js frontend, modular NestJS API, separate Worker, PostgreSQL, and Prisma. | Baseline (governed) | Source §§1, 2, 16; repository mandate | No application scaffolding exists in Phase 0. |
| DL-003 | 2026-08-01 | Target the documented Microsoft Azure architecture. | Baseline (governed) | Source §2.4; repository mandate | Region, topology, tiers, RPO, and RTO remain open. |
| DL-004 | 2026-08-01 | Enforce RBAC plus backend data-scope authorization; UI hiding is never sufficient. | Baseline (governed) | Source §4 | Detailed permission/scope policy remains open. |
| DL-005 | 2026-08-01 | Use opaque QR public codes and separate survey templates from location-specific QR sources. | Baseline (governed) | Source §5 | Rotation and reassignment history remain open. |
| DL-006 | 2026-08-01 | Published survey history is immutable and each response remains linked to the exact version answered. | Baseline (governed) | Source §6 | Retention/anonymization reconciliation remains open. |
| DL-007 | 2026-08-01 | Store phone numbers only with application-level encryption, Key Vault-protected keys, masked display, limited decryption, and audit events. | Baseline (governed) | Source §12 | Cryptographic and recovery design remains open. |
| DL-008 | 2026-08-01 | Use Microsoft Entra ID for production staff authentication; do not store staff passwords in the platform. | Baseline (governed) | Source §11 | Tenant/app/session configuration remains open. |
| DL-009 | 2026-08-01 | Add an integration outbox from the beginning and use explicit contracts for future connectors. | Baseline (governed) | Source §15; repository mandate | Event schema and lifecycle remain Phase 1 work. |
| DL-010 | 2026-08-01 | Exclude the items listed in source §18 from Version 1. | Baseline (governed) | Source §18 | Any inclusion requires approved scope change and, when architectural, an ADR. |
| DL-011 | 2026-08-01 | Complete requirements/governance documentation before writing application code. | Baseline (governed) | Source §17 Phase 0; task mandate | Current repository status is Phase 0 draft. |

## Decision-recording procedure

1. Reference the related open-question ID and source section.
2. Record the options considered and the approved outcome.
3. Name the decision owner and approval date.
4. Use an ADR when the choice changes architecture, technology, data ownership, deployment topology, security model, or a durable cross-cutting convention.
5. Update affected Phase 0 documents, traceability, project status, and changelog.

No unresolved item is implicitly approved by silence or by implementation.
