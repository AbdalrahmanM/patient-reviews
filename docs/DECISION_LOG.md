# Decision Log

## Purpose

This log records governed architecture baselines and future project-owner decisions. “Baseline” entries restate the primary source and current task mandate; they are not new recommendations.

| ID | Date | Decision | Status | Authority | Notes |
| --- | --- | --- | --- | --- | --- |
| DL-001 | 2026-08-01 | Use a Modular Monolith and do not begin with Microservices. | Baseline (governed) | Source §1; repository mandate | Microservices require an approved ADR. |
| DL-002 | 2026-08-01 | Use a pnpm monorepo with a Next.js frontend, modular NestJS API, separate Worker, PostgreSQL, and Prisma. | Baseline (governed) | Source §§1, 2, 16; repository mandate | No application scaffolding exists in Phase 0. |
| DL-003 | 2026-08-01 | Target the documented Microsoft Azure architecture. | Baseline (governed) | Source §2.4; repository mandate | Region, topology, tiers, RPO, and RTO remain open. |
| DL-004 | 2026-08-01 | Enforce RBAC plus backend data-scope authorization; UI hiding is never sufficient. | Baseline (governed) | Source §4 | Logical permission/scope policy approved by DL-045 through DL-047. |
| DL-005 | 2026-08-01 | Use opaque QR public codes and separate survey templates from location-specific QR sources. | Baseline (governed) | Source §5 | Lifecycle/history approved by DL-051; production entropy remains open. |
| DL-006 | 2026-08-01 | Published survey history is immutable and each response remains linked to the exact version answered. | Baseline (governed) | Source §6 | Retention/anonymization reconciliation remains open. |
| DL-007 | 2026-08-01 | Store phone numbers only with application-level encryption, Key Vault-protected keys, masked display, limited decryption, and audit events. | Baseline (governed) | Source §12 | Cryptographic and recovery design remains open. |
| DL-008 | 2026-08-01 | Use Microsoft Entra ID for production staff authentication; do not store staff passwords in the platform. | Baseline (governed) | Source §11 | Logical identity approved by DL-056; production session/Conditional Access remains open. |
| DL-009 | 2026-08-01 | Add an integration outbox from the beginning and use explicit contracts for future connectors. | Baseline (governed) | Source §15; repository mandate | Event schema and lifecycle remain Phase 1 work. |
| DL-010 | 2026-08-01 | Exclude the items listed in source §18 from Version 1. | Baseline (governed) | Source §18 | Any inclusion requires approved scope change and, when architectural, an ADR. |
| DL-011 | 2026-08-01 | Complete requirements/governance documentation before writing application code. | Baseline (governed) | Source §17 Phase 0; task mandate | Phase 0 approved; Phase 1 not started. |

## Project-owner decisions approved on 2026-08-01

The following entries record only the numbered project-owner decisions supplied for this Phase 0 task. They do not close any broader canonical decision whose remaining parameters are listed in `docs/phase-0/OWNER_DECISION_PACKET.md`.

| ID | Date | Decision | Status | Authority | Notes |
| --- | --- | --- | --- | --- | --- |
| DL-012 | 2026-08-01 | A patient must normally be able to complete the survey in approximately one minute. | Approved | Project owner item 1 | Performance/UX target; exact measurement protocol remains a pilot detail. |
| DL-013 | 2026-08-01 | Patients do not sign in; they scan, select a supported language, answer, optionally request contact, and submit. | Approved | Project owner item 2 | Public patient actor, not an RBAC role. |
| DL-014 | 2026-08-01 | Initial supported languages are Turkish, Arabic, and English. | Approved | Project owner item 3 | Arabic requires RTL support under repository governance. |
| DL-015 | 2026-08-01 | Automatic browser-language detection is a future enhancement. | Approved | Project owner item 4 | Deferred post-Version 1. |
| DL-016 | 2026-08-01 | A low rating is any rating less than or equal to 3. | Approved | Project owner item 5 | Applies to any rating answer. |
| DL-017 | 2026-08-01 | Any rating <=3 shows a mandatory reason field; client and backend reject a missing or too-short reason using the configured minimum. | Approved | Project owner item 6 | Validation semantics approved by DL-049. |
| DL-018 | 2026-08-01 | Low-rating priority maps 3 to Medium, 2 to High, and 1 to Critical. | Approved | Project owner item 7 | One-case/lowest-rating basis approved by DL-048. |
| DL-019 | 2026-08-01 | Only the Admin manages survey questions and translations in Version 1; Department Manager editing is future scope. | Approved | Project owner item 8 | Admin is normalized to `SUPER_ADMIN`. |
| DL-020 | 2026-08-01 | The Admin has unrestricted system-management access across organization, surveys, QR sources, identity/authorization, audit, reports, and settings. | Approved | Project owner item 9 | Sensitive case/phone commands remain granular. |
| DL-021 | 2026-08-01 | Department Managers are limited to explicitly assigned departments and may read responses/cases, print/export authorized information, and add internal notes. | Approved | Project owner item 10 | No cross-department access. |
| DL-022 | 2026-08-01 | Doctor evaluations are viewable only by Super Admin, General Manager, and Chief Medical Officer. | Approved | Project owner item 11 | Quality/Patient Experience and Department Manager are denied doctor details. |
| DL-023 | 2026-08-01 | Senior Management can read authorized department KPIs/comparisons/cases/reports and export/print, but cannot change system structure. | Approved | Project owner item 12 | Senior Management is a grouping, not a separate role. |
| DL-024 | 2026-08-01 | The system uses one staff dashboard with permission-dependent navigation and data. | Approved | Project owner item 13 | No separately implemented dashboard applications. |
| DL-025 | 2026-08-01 | The patient interface is mobile-first, polished, accessible, fast, and optimized for QR-based smartphone access. | Approved | Project owner item 14 | Applies from Version 1. |
| DL-026 | 2026-08-01 | One survey template may be linked to multiple QR sources. | Approved | Project owner item 15 | Template and source are distinct concepts. |
| DL-027 | 2026-08-01 | QR sources identify department, unit, floor, and physical location where applicable. | Approved | Project owner item 16 | Hybrid explicit scope approved by DL-046. |
| DL-028 | 2026-08-01 | Public QR URLs use opaque codes and expose no department/patient names, internal IDs, or sensitive information. | Approved | Project owner item 17 | Server resolves internal context. |
| DL-029 | 2026-08-01 | Nursing can reuse one survey template across multiple location-specific QR sources. | Approved | Project owner item 18 | Preserves source-level analysis. |
| DL-030 | 2026-08-01 | Doctor-service surveys can reuse one template across location-specific QR sources when source analysis is required. | Approved | Project owner item 19 | No named physician in Version 1. |
| DL-031 | 2026-08-01 | Published survey versions are immutable; edits create a new draft and historical responses remain linked to the exact answered version. | Approved | Project owner item 20 | Lifecycle approved by DL-050. |
| DL-032 | 2026-08-01 | Negative ratings automatically create follow-up cases. | Approved | Project owner item 21 | Trigger is any rating <=3. |
| DL-033 | 2026-08-01 | Follow-up cases contain the approved source/context, response, contact, assignment, note, status, priority, date, and immutable activity-history fields. | Approved | Project owner item 22 | State machine approved by DL-052. |
| DL-034 | 2026-08-01 | Negative-case notifications appear in-dashboard; no per-response immediate email is sent; cases are summarized end-of-day for authorized Quality/Patient Experience recipients. | Approved | Project owner item 23 | Exact recipients/schedule/service remain DEC-018. |
| DL-035 | 2026-08-01 | Daily/monthly reporting, advanced analytics, printing, Excel export, and PDF export are required. | Approved | Project owner item 24 | Metrics approved by DL-054; production export/artifact controls remain DEC-020 and DEC-030. |
| DL-036 | 2026-08-01 | HIS integration is future-ready but outside Version 1. | Approved | Project owner item 25 | Core transactions remain decoupled. |
| DL-037 | 2026-08-01 | Future integrations use explicit APIs/contracts and the integration outbox. | Approved | Project owner item 26 | Outbox is atomic with the producing transaction. |
| DL-038 | 2026-08-01 | The approved security baseline includes transport/storage encryption, phone encryption, backend authorization, audit, sessions, web/API defenses, rate limiting, backups, retention/deletion policy, and no patient data in QR/public URLs. | Approved | Project owner item 27 | Unresolved policy parameters remain open. |
| DL-039 | 2026-08-01 | Abuse prevention may combine IP/QR limits, anonymous cookies, idempotency, duplicate detection, suspicion-triggered CAPTCHA, and a future visit token. | Approved | Project owner item 28 | Exact values/provider remain DEC-025; visit token is deferred. |
| DL-040 | 2026-08-01 | Production staff authentication uses Microsoft Entra ID, secure sessions, SSO, and MFA/step-up for sensitive actions. | Approved | Project owner item 29 | Logical model approved by DL-056; production controls remain DEC-017. |
| DL-041 | 2026-08-01 | The architecture remains a pnpm Modular Monolith with Next.js, NestJS, Worker, PostgreSQL, Prisma, and Azure target hosting. | Approved | Project owner item 30 | Stack changes require an approved ADR. |
| DL-042 | 2026-08-01 | Microservices are not used in Version 1. | Approved | Project owner item 31 | Deferred post-Version 1 and requires ADR if reconsidered. |
| DL-043 | 2026-08-01 | HIS, Power BI, SMS/WhatsApp, per-visit tokens, mobile apps, AI comment analysis, and related listed capabilities are excluded from Version 1. | Approved | Project owner item 32 | Includes all owner-listed exclusions; named-physician evaluation remains excluded by the source. |

## Final coding-blocker decisions approved on 2026-08-01

These 15 entries are the authoritative, once-only records closing the former coding blockers. Their detailed contracts are maintained in the referenced governed documents. Production-only values are not approved by these entries.

| ID | Date | Canonical decision | Approved outcome | Status | Authority |
| --- | --- | --- | --- | --- | --- |
| DL-044 | 2026-08-01 | DEC-001 | Approve SRS Version 1 after incorporating this decision set. Precedence: dated approved owner decisions; approved SRS Version 1; approved ADRs within technical scope when consistent with the SRS; preserved source DOCX; derived documents. Unresolved conflicts return to the owner. | Approved | Project owner |
| DL-045 | 2026-08-01 | DEC-003 | Approve the granular permission catalog and default-deny RBAC matrix with the stated doctor-data, phone-decryption, Super-Admin-only management, scoped-export, audit, and backend-enforcement restrictions. | Approved | Project owner |
| DL-046 | 2026-08-01 | DEC-004 | Approve the hybrid explicit-scope model and immutable submission-time organization/QR context. | Approved | Project owner |
| DL-047 | 2026-08-01 | DEC-005 | Approve multiple effective-dated role/scope assignments, scoped grant combination, explicit-deny precedence, independent doctor eligibility, immediate logical revocation, and audit. | Approved | Project owner |
| DL-048 | 2026-08-01 | DEC-007 | Create one case per qualifying response, prioritize by its lowest rating, and retain all triggering-answer references without unnecessary sensitive-data duplication. | Approved | Project owner |
| DL-049 | 2026-08-01 | DEC-008 | Require both 4 words and 20 normalized characters, maximum 1000 characters, Unicode-aware segmentation, NFC and whitespace normalization for validation, original-text preservation, and backend authority; values remain Admin-configurable. | Approved | Project owner |
| DL-050 | 2026-08-01 | DEC-009 | Approve one editable draft and one active published version per template, immediate prospective publication, immutable published versions, rollback by publishing a new version, prospective withdrawal, and the specified publication evidence. | Approved | Project owner |
| DL-051 | 2026-08-01 | DEC-010 | Approve effective-dated QR assignment history, Super-Admin-only lifecycle actions, immutable response context, prospective relinking, mandatory rotation triggers, generic localized unavailable behavior, and audit. QR entropy remains DEC-025. | Approved | Project owner |
| DL-052 | 2026-08-01 | DEC-011 | Approve a separate complaint classification and the Version 1 case state machine, closure/reopen evidence, immutable case activity, scoped classification, and separate security audit. | Approved | Project owner |
| DL-053 | 2026-08-01 | DEC-013 | Approve explicit versioned optional contact-request consent, follow-up-only purpose, E.164 normalization and authenticated encryption, masked display, controlled/audited decryption, withdrawal event, and future-policy disposition. | Approved | Project owner |
| DL-054 | 2026-08-01 | DEC-014 | Approve the centralized Version 1 metric dictionary, UTC storage, Europe/Istanbul reporting boundaries, stated formulas, pre-aggregation scope filtering, full-precision calculation, two-decimal display, and continued exclusion of true participation rate. | Approved | Project owner |
| DL-055 | 2026-08-01 | DEC-015 | Approve a patient-facing, translated, versioned single-choice dissatisfaction-reason question, separate from mandatory free text, with an `Other` option, stored reason codes, Admin-owned taxonomy, and no AI analysis. | Approved | Project owner |
| DL-056 | 2026-08-01 | DEC-016 | Approve JIT internal-user provisioning keyed by Entra tenant ID plus immutable object ID, configured-tenant restriction, internally managed authorization, immediate local deactivation, audited lifecycle actions, and separate non-production registrations/test accounts. | Approved | Project owner |
| DL-057 | 2026-08-01 | DEC-022 | Approve the provisional Turkish/hospital privacy and legal logical baseline, required privacy workflow records, named-role ownership requirement, and synthetic-data-only restriction pending formal production validation. | Approved for logical design only | Project owner |
| DL-058 | 2026-08-01 | DEC-024 | Approve the transactional append/outbox audit architecture, minimum event envelope, application append-only behavior, separation from CaseActivity, and prohibited payload fields. Production audit operations remain gated. | Approved for logical design only | Project owner |

## Phase 1 project-owner decisions approved on 2026-08-01

These decisions close the remaining Phase 1 UX questions. They do not approve final brand assets and do not close any production or pilot gate.

| ID | Date | Design question | Approved outcome | Status | Authority |
| --- | --- | --- | --- | --- | --- |
| DL-059 | 2026-08-01 | DQ-013 | Approve a modern, clean, corporate healthcare direction using white and calm blue-based surfaces, semantic design tokens, accessible contrast, non-color cues, calm patient screens, and professional institutional staff screens. Use the official Medar logo when an approved source asset is supplied. Exact brand values and final assets remain non-blocking implementation inputs. | Approved | Project owner |
| DL-060 | 2026-08-01 | DQ-014 | Approve the hybrid patient model: brief language/introduction stage; one compact scrolling page with six ratings; inline structured reason and mandatory free text for any rating <=3; optional inline contact/phone fields; one submit action; and a dedicated localized success result. One-question-per-page is excluded from Version 1. | Approved | Project owner |
| DL-061 | 2026-08-01 | DQ-015 | Approve summary-first GM/Senior Management views, operational DM/QPE views, clinical-quality CMO views, governance-oriented Super Admin views, moderate default table density, persistent desktop role-aware navigation where space permits, responsive staff adaptations, and formal simplified print/export layouts with required scope metadata and no phone representation. | Approved | Project owner |

## Phase 1 approval

On 2026-08-01 the project owner reviewed the Phase 1A, Phase 1B, and Phase 1C design package, accepted the final `APPROVE_WITH_NON_BLOCKING_ACTIONS` recommendation, and approved Phase 1 on branch `phase-1/system-design`. The governed statement is **PHASE 1 APPROVED — READY FOR PROJECT SETUP**. This approval permits Phase 2 to establish only the approved repository toolchain and implementation foundations; Phase 2 has not started. Production/pilot gates, synthetic-data-only restrictions, Version 1 exclusions, and remaining non-blocking refinements continue unchanged.

## Phase 5B project-owner decision approved on 2026-08-09

| ID | Date | Decision | Status | Authority | Notes |
| --- | --- | --- | --- | --- | --- |
| DL-062 | 2026-08-09 | Resolve Phase 5B portions of DEC-018/019 with Europe/Istanbul creation days, 00:05 next-day eligibility, creation-day-only membership, canonical role/scope recipient resolution, safe unresolved-recipient evidence, idempotent batches, and no production delivery or escalation. | Approved | Project owner | Production provider/sender/addresses/scheduler infrastructure and later retry/delivery operations remain deferred. |

## Public duplicate-submission decision approved on 2026-08-16

| ID | Date | Decision | Status | Authority | Notes |
| --- | --- | --- | --- | --- | --- |
| DL-063 | 2026-08-16 | Use separate database-authoritative UUID-v4 idempotency and anonymous-browser cooldown layers; block the same browser plus stable QR source for 15 minutes, allow different sources immediately, and do not use IP or fingerprinting as identity. | Approved | Project-owner duplicate-prevention task | Closes the 15-minute cooldown, stable-source key, anonymous-cookie, and replay semantics within DEC-025; final production abuse retention/CAPTCHA/rate-limit parameters remain open. |
| DL-064 | 2026-08-16 | Supersede DL-063's 15-minute value with one response per anonymous browser token and stable QR source per rolling 24-hour window; return typed `DUPLICATE_RESPONSE_WINDOW` conflict and localized already-received state. | Approved | Project-owner 24-hour duplicate-window task | Keeps the approved hash, cookie, stable-source, atomic guard, privacy, and replay architecture unchanged; final production abuse retention/CAPTCHA/rate-limit parameters remain open. |

## Decision-recording procedure

1. Reference the related open-question ID and source section.
2. Record the options considered and the approved outcome.
3. Name the decision owner and approval date.
4. Use an ADR when the choice changes architecture, technology, data ownership, deployment topology, security model, or a durable cross-cutting convention.
5. Update affected Phase 0 documents, traceability, project status, and changelog.

No unresolved item is implicitly approved by silence or by implementation.
