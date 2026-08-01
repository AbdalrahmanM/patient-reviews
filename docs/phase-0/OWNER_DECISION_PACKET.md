# Project-Owner Decision Packet

## Document control

- Project: Medar Patient Experience Platform
- Phase: Phase 0 - Requirements Baseline
- Date: 2026-08-01
- Status: Approved coding baseline; production and pilot gates remain open
- Primary source: `docs/source/Technical_Architecture_Implementation_Plan.docx`, Version 1.0
- Approved SRS: `docs/phase-0/SRS_V1.md`
- Authoritative decision records: `docs/DECISION_LOG.md`

## Document precedence

Approved under DEC-001:

1. Dated and approved project-owner decisions.
2. Approved SRS Version 1.
3. Approved ADRs within their technical scope, provided they do not conflict with the SRS.
4. The preserved Technical Architecture source DOCX.
5. Derived matrices, checklists, audits, and explanatory documents.

Any unresolved conflict is returned to the project owner and is not resolved silently.

## Status summary

| Status | Count | Decisions |
| --- | ---: | --- |
| `RESOLVED_BY_PROJECT_OWNER` | 18 | DEC-001 through DEC-016 except DEC-017 and DEC-018 through DEC-024 except DEC-017 through DEC-021 and DEC-023; explicitly: DEC-001, DEC-002, DEC-003, DEC-004, DEC-005, DEC-006, DEC-007, DEC-008, DEC-009, DEC-010, DEC-011, DEC-012, DEC-013, DEC-014, DEC-015, DEC-016, DEC-022, DEC-024 |
| `REQUIRED_BEFORE_PRODUCTION` | 14 | DEC-017, DEC-018, DEC-019, DEC-020, DEC-021, DEC-023, DEC-025, DEC-026, DEC-027, DEC-028, DEC-029, DEC-030, DEC-031, DEC-032 |
| `DEFERRED_POST_V1` | 1 | DEC-033 |
| `BLOCKER_BEFORE_CODING` | 0 | None |

## Resolved coding baseline

The final 15 former coding blockers are recorded once in `docs/DECISION_LOG.md` as DL-044 through DL-058. The implementation-facing contracts are:

- DEC-003, DEC-004, DEC-005, and DEC-016: `AUTHORIZATION_MODEL_V1.md` and `RBAC_MATRIX.md`.
- DEC-007 and DEC-011: `CASE_LIFECYCLE_V1.md`.
- DEC-008, DEC-009, DEC-010, and DEC-015: `SURVEY_RULES.md` and SRS Version 1.
- DEC-013 and DEC-022: `PRIVACY_LOGICAL_BASELINE.md`, `DATA_RETENTION.md`, and SRS Version 1.
- DEC-014: `METRIC_DICTIONARY_V1.md`.
- DEC-024: `AUDIT_EVENT_CONTRACT_V1.md`.
- DEC-001: this precedence rule and approved SRS Version 1.

## Production and pilot decisions still open

| Decision | Gate | Required decision |
| --- | --- | --- |
| DEC-017 | Production | Conditional Access, MFA/session lifetime, revocation propagation, privileged activation, and break-glass policy |
| DEC-018 | Production | Exact report recipients, cutoffs, delivery schedule, and email service/sender |
| DEC-019 | Production | Job retry/backoff, missed-run recovery, failure escalation, and bounce handling |
| DEC-020 | Production | Large-export threshold, generation controls, expiry, watermarking, and download policy |
| DEC-021 | Production | Category-specific retention, disposition, legal hold, backup treatment, purge evidence, and accountable owner |
| DEC-023 | Production | Phone cryptography, key versioning/rotation, re-encryption, recovery, and break-glass design |
| DEC-025 | Production | QR entropy/collision handling, rate limits, idempotency/duplicate windows, cookie duration, CAPTCHA/provider rules, false-positive handling, and abuse retention |
| DEC-026 | Production | Azure region, environment placement/isolation, tiers, scaling, and budget |
| DEC-027 | Production | Ingress, private networking, DNS/certificates, CORS/CSP origins, and egress topology |
| DEC-028 | Production | Availability target, RPO/RTO, backups, restore tests, and disaster recovery |
| DEC-029 | Production | Operational RACI, incidents, security/privacy response, deployment, migrations, rollback, and support |
| DEC-030 | Production | Report-snapshot format, artifact lifecycle, regeneration, storage, expiry, and retention |
| DEC-031 | Production | Translation approvers, completeness/fallback, and Arabic RTL/accessibility/print quality gates |
| DEC-032 | Pilot | Locations, named trial users, duration, success/stop criteria, and go/no-go owner |

These decisions remain open. Their former recommendations are not approvals, and no duration, threshold, region, provider, owner, or production configuration is inferred.

## Version 1 exclusions

DEC-033 remains `DEFERRED_POST_V1`. Browser-language detection, Department Manager survey editing, HIS integration, Power BI, SMS/WhatsApp, per-visit tokens, native mobile apps, AI comment analysis, named-physician evaluation, true participation rate, and Microservices are not Version 1 scope. A later inclusion requires a dated scope decision and, when architectural, an approved ADR.

## Legacy open-question mapping

The original OQ-001 through OQ-033 mapping remains in `docs/OPEN_QUESTIONS.md`. It is traceability only and does not reopen an approved decision.
