# Coding-Blocker Questionnaire - Final Resolution Record

## Status

- Date finalized: 2026-08-01
- Project-owner coding blockers originally presented: 15
- Resolved: 15
- Remaining coding blockers: 0
- Production/pilot decisions are intentionally excluded from this resolution table.

The following table is the once-only closure checklist for the former coding blockers. The authoritative approvals are DL-044 through DL-058 in `docs/DECISION_LOG.md`.

| Former blocker | Final approved answer | Decision-log record |
| --- | --- | --- |
| DEC-001 | Approve SRS Version 1 and the stated five-level precedence rule; unresolved conflicts return to the owner. | DL-044 |
| DEC-003 | Approve the granular default-deny permission catalog and mandatory role, doctor-data, phone, export, audit, and backend rules. | DL-045 |
| DEC-004 | Use the hybrid explicit-scope model and immutable submission-time organization/QR context. | DL-046 |
| DEC-005 | Allow multiple effective-dated role/scope assignments; scoped grants combine, explicit deny overrides, doctor eligibility remains independent, and logical revocation is immediate. | DL-047 |
| DEC-007 | Create one case per qualifying response, prioritize by lowest rating, and retain all triggering-answer references. | DL-048 |
| DEC-008 | Require 4 words and 20 normalized characters, maximum 1000; use Unicode-aware segmentation, NFC and whitespace normalization for validation, retain original text, and treat the backend as authoritative. | DL-049 |
| DEC-009 | One editable draft and one active published version; immediate prospective publication; immutable versions; rollback through a new version; prospective withdrawal; required publication evidence. | DL-050 |
| DEC-010 | Effective-dated QR assignment history, Super-Admin-only lifecycle actions, prospective relinking, specified rotation triggers, generic localized unavailable response, and audit. | DL-051 |
| DEC-011 | Follow-up case is not automatically a complaint; use the approved statuses, transition table, closure/reopen evidence, immutable CaseActivity, and separate AuditEvent. | DL-052 |
| DEC-013 | Explicit versioned optional contact request, follow-up-only purpose, E.164 before authenticated encryption, masked default, controlled/audited plaintext access, withdrawal event, and future-policy disposition. | DL-053 |
| DEC-014 | Approve the centralized metric dictionary, UTC storage, Europe/Istanbul boundaries, formulas, authorization-first aggregation, precision/rounding, and true-participation-rate exclusion. | DL-054 |
| DEC-015 | Use a patient-facing versioned single-choice dissatisfaction reason, separate from mandatory free text, including `Other`; store codes with response/case; Admin owns taxonomy; no AI. | DL-055 |
| DEC-016 | JIT internal user provisioning keyed by configured Entra tenant plus immutable object ID; internal authorization; immediate local disable; audited lifecycle; separate non-production registrations/test accounts. | DL-056 |
| DEC-022 | Use the provisional Turkish/hospital privacy logical baseline and synthetic data only pending formal privacy/legal production validation. | DL-057 |
| DEC-024 | Use transactional append/outbox audit events with the approved envelope, append-only application behavior, CaseActivity separation, and prohibited payload list. | DL-058 |

## Closure checks

- No former coding blocker remains in `docs/OPEN_QUESTIONS.md`.
- DEC-017 through DEC-021, DEC-023, DEC-025 through DEC-032 remain production/pilot gates.
- DEC-033 remains deferred post-Version 1.
- QR entropy and collision handling are assigned to production decision DEC-025, not DEC-010.
