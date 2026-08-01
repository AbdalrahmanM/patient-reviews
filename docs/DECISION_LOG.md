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

## Project-owner decisions approved on 2026-08-01

The following entries record only the numbered project-owner decisions supplied for this Phase 0 task. They do not close any broader canonical decision whose remaining parameters are listed in `docs/phase-0/OWNER_DECISION_PACKET.md`.

| ID | Date | Decision | Status | Authority | Notes |
| --- | --- | --- | --- | --- | --- |
| DL-012 | 2026-08-01 | A patient must normally be able to complete the survey in approximately one minute. | Approved | Project owner item 1 | Performance/UX target; exact measurement protocol remains a pilot detail. |
| DL-013 | 2026-08-01 | Patients do not sign in; they scan, select a supported language, answer, optionally request contact, and submit. | Approved | Project owner item 2 | Public patient actor, not an RBAC role. |
| DL-014 | 2026-08-01 | Initial supported languages are Turkish, Arabic, and English. | Approved | Project owner item 3 | Arabic requires RTL support under repository governance. |
| DL-015 | 2026-08-01 | Automatic browser-language detection is a future enhancement. | Approved | Project owner item 4 | Deferred post-Version 1. |
| DL-016 | 2026-08-01 | A low rating is any rating less than or equal to 3. | Approved | Project owner item 5 | Applies to any rating answer. |
| DL-017 | 2026-08-01 | Any rating <=3 shows a mandatory reason field; client and backend reject a missing or too-short reason using the configured minimum. | Approved | Project owner item 6 | Minimum unit/default remain DEC-008. |
| DL-018 | 2026-08-01 | Low-rating priority maps 3 to Medium, 2 to High, and 1 to Critical. | Approved | Project owner item 7 | Multi-answer priority basis remains DEC-007. |
| DL-019 | 2026-08-01 | Only the Admin manages survey questions and translations in Version 1; Department Manager editing is future scope. | Approved | Project owner item 8 | Admin is normalized to `SUPER_ADMIN`. |
| DL-020 | 2026-08-01 | The Admin has unrestricted system-management access across organization, surveys, QR sources, identity/authorization, audit, reports, and settings. | Approved | Project owner item 9 | Sensitive case/phone commands remain granular. |
| DL-021 | 2026-08-01 | Department Managers are limited to explicitly assigned departments and may read responses/cases, print/export authorized information, and add internal notes. | Approved | Project owner item 10 | No cross-department access. |
| DL-022 | 2026-08-01 | Doctor evaluations are viewable only by Super Admin, General Manager, and Chief Medical Officer. | Approved | Project owner item 11 | Quality/Patient Experience and Department Manager are denied doctor details. |
| DL-023 | 2026-08-01 | Senior Management can read authorized department KPIs/comparisons/cases/reports and export/print, but cannot change system structure. | Approved | Project owner item 12 | Senior Management is a grouping, not a separate role. |
| DL-024 | 2026-08-01 | The system uses one staff dashboard with permission-dependent navigation and data. | Approved | Project owner item 13 | No separately implemented dashboard applications. |
| DL-025 | 2026-08-01 | The patient interface is mobile-first, polished, accessible, fast, and optimized for QR-based smartphone access. | Approved | Project owner item 14 | Applies from Version 1. |
| DL-026 | 2026-08-01 | One survey template may be linked to multiple QR sources. | Approved | Project owner item 15 | Template and source are distinct concepts. |
| DL-027 | 2026-08-01 | QR sources identify department, unit, floor, and physical location where applicable. | Approved | Project owner item 16 | Exact hierarchy remains DEC-004. |
| DL-028 | 2026-08-01 | Public QR URLs use opaque codes and expose no department/patient names, internal IDs, or sensitive information. | Approved | Project owner item 17 | Server resolves internal context. |
| DL-029 | 2026-08-01 | Nursing can reuse one survey template across multiple location-specific QR sources. | Approved | Project owner item 18 | Preserves source-level analysis. |
| DL-030 | 2026-08-01 | Doctor-service surveys can reuse one template across location-specific QR sources when source analysis is required. | Approved | Project owner item 19 | No named physician in Version 1. |
| DL-031 | 2026-08-01 | Published survey versions are immutable; edits create a new draft and historical responses remain linked to the exact answered version. | Approved | Project owner item 20 | Lifecycle parameters remain DEC-009. |
| DL-032 | 2026-08-01 | Negative ratings automatically create follow-up cases. | Approved | Project owner item 21 | Trigger is any rating <=3. |
| DL-033 | 2026-08-01 | Follow-up cases contain the approved source/context, response, contact, assignment, note, status, priority, date, and immutable activity-history fields. | Approved | Project owner item 22 | State transitions remain DEC-011. |
| DL-034 | 2026-08-01 | Negative-case notifications appear in-dashboard; no per-response immediate email is sent; cases are summarized end-of-day for authorized Quality/Patient Experience recipients. | Approved | Project owner item 23 | Exact recipients/schedule/service remain DEC-018. |
| DL-035 | 2026-08-01 | Daily/monthly reporting, advanced analytics, printing, Excel export, and PDF export are required. | Approved | Project owner item 24 | Metric/export parameters remain DEC-014, DEC-020, and DEC-030. |
| DL-036 | 2026-08-01 | HIS integration is future-ready but outside Version 1. | Approved | Project owner item 25 | Core transactions remain decoupled. |
| DL-037 | 2026-08-01 | Future integrations use explicit APIs/contracts and the integration outbox. | Approved | Project owner item 26 | Outbox is atomic with the producing transaction. |
| DL-038 | 2026-08-01 | The approved security baseline includes transport/storage encryption, phone encryption, backend authorization, audit, sessions, web/API defenses, rate limiting, backups, retention/deletion policy, and no patient data in QR/public URLs. | Approved | Project owner item 27 | Unresolved policy parameters remain open. |
| DL-039 | 2026-08-01 | Abuse prevention may combine IP/QR limits, anonymous cookies, idempotency, duplicate detection, suspicion-triggered CAPTCHA, and a future visit token. | Approved | Project owner item 28 | Exact values/provider remain DEC-025; visit token is deferred. |
| DL-040 | 2026-08-01 | Production staff authentication uses Microsoft Entra ID, secure sessions, SSO, and MFA/step-up for sensitive actions. | Approved | Project owner item 29 | Logical/production parameters remain DEC-016 and DEC-017. |
| DL-041 | 2026-08-01 | The architecture remains a pnpm Modular Monolith with Next.js, NestJS, Worker, PostgreSQL, Prisma, and Azure target hosting. | Approved | Project owner item 30 | Stack changes require an approved ADR. |
| DL-042 | 2026-08-01 | Microservices are not used in Version 1. | Approved | Project owner item 31 | Deferred post-Version 1 and requires ADR if reconsidered. |
| DL-043 | 2026-08-01 | HIS, Power BI, SMS/WhatsApp, per-visit tokens, mobile apps, AI comment analysis, and related listed capabilities are excluded from Version 1. | Approved | Project owner item 32 | Includes all owner-listed exclusions; named-physician evaluation remains excluded by the source. |

## Decision-recording procedure

1. Reference the related open-question ID and source section.
2. Record the options considered and the approved outcome.
3. Name the decision owner and approval date.
4. Use an ADR when the choice changes architecture, technology, data ownership, deployment topology, security model, or a durable cross-cutting convention.
5. Update affected Phase 0 documents, traceability, project status, and changelog.

No unresolved item is implicitly approved by silence or by implementation.
