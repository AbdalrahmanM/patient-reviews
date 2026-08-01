# Data Retention

## Status and constraint

The primary source requires hospital-policy-driven retention but does not approve any duration. This document therefore records source invariants and canonical decision placeholders only. No retention duration in this file is implied or recommended. Final category schedules are `[DECISION REQUIRED: DEC-021]`; the governing privacy framework is `[DECISION REQUIRED: DEC-022]`.

## Source invariants

- Every response remains linked to the exact survey version answered so historical reports are not rewritten by later question changes.
- Published survey versions with historical responses are not edited in place.
- Previous case edits are not deleted during normal case management; each action creates a `CaseActivity` entry.
- Phone numbers are encrypted, masked in list views, permission-restricted for decryption, and audited when decrypted.
- Azure database backup and retention settings must follow hospital policy rather than service defaults.
- Changing retention settings requires re-authentication or step-up MFA.
- Patient details are not included in email reports.
- Abuse indicators are logged without aggressive device fingerprinting.

“Permanently linked” is treated here as a referential-integrity requirement, not approval for indefinite storage of identifiable data. The owner must reconcile historical accuracy with applicable deletion or anonymization duties.

## Retention schedule requiring approval

| Data category | Source constraint | Approved period/action |
| --- | --- | --- |
| Survey templates and published versions | Preserve exact historical version | [DECISION REQUIRED: DEC-021] |
| Responses and answers | Preserve version linkage | [DECISION REQUIRED: DEC-021] |
| Free-text patient comments | Free text is an initial question type | [DECISION REQUIRED: DEC-021] |
| Contact-request phone numbers | Encrypted, masked, restricted, audited | [DECISION REQUIRED: DEC-013, DEC-021] |
| Follow-up cases | Preserve service-recovery record | [DECISION REQUIRED: DEC-021] |
| Case activity history | Append-only during normal operation | [DECISION REQUIRED: DEC-021] |
| Audit logs | Security-relevant actions | [DECISION REQUIRED: DEC-021, DEC-024] |
| Technical logs and telemetry | Must not contain sensitive patient data | [DECISION REQUIRED: DEC-021] |
| Unauthorized-access and abuse indicators | Needed for security monitoring | [DECISION REQUIRED: DEC-021, DEC-025] |
| In-app notifications | Contains scoped operational information | [DECISION REQUIRED: DEC-021] |
| Email delivery metadata | Email excludes patient details | [DECISION REQUIRED: DEC-021] |
| Generated exports | Sensitive and permission-scoped | [DECISION REQUIRED: DEC-020, DEC-021] |
| Report snapshots | Phase 9 requirement | [DECISION REQUIRED: DEC-021, DEC-030] |
| Database backups | Hospital-policy controlled | [DECISION REQUIRED: DEC-021, DEC-028] |
| Blob Storage files | Images/reports target | [DECISION REQUIRED: DEC-021] |
| Integration-outbox events | Future connector input | [DECISION REQUIRED: DEC-021] |

## Policy decisions required

- `[DECISION REQUIRED: DEC-022]` Identify applicable hospital, legal, regulatory, accreditation, and contractual requirements.
- `[DECISION REQUIRED: DEC-021]` Approve retention start events, durations, archival rules, disposition, legal holds, backup treatment, purge operation, and evidence for every category.
- `[DECISION REQUIRED: DEC-013]` Define patient notice, contact-consent withdrawal, phone-data correction/deletion handling, and identity verification.
- `[DECISION REQUIRED: DEC-020, DEC-030]` Define export/report artifact expiry, revocation, regeneration, secure disposal, and evidence.
- `[DECISION REQUIRED: DEC-017, DEC-024]` Define retention-policy change authority, step-up, approval, and audit workflow.
