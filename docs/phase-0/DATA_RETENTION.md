# Data Retention

## Status and constraint

The primary source requires hospital-policy-driven retention but does not approve any duration. This document therefore records source invariants and decision placeholders only. No retention duration in this file is implied or recommended.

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
| Survey templates and published versions | Preserve exact historical version | [DECISION REQUIRED] |
| Responses and answers | Preserve version linkage | [DECISION REQUIRED] |
| Free-text patient comments | Free text is an initial question type | [DECISION REQUIRED] |
| Contact-request phone numbers | Encrypted, masked, restricted, audited | [DECISION REQUIRED] |
| Follow-up cases | Preserve service-recovery record | [DECISION REQUIRED] |
| Case activity history | Append-only during normal operation | [DECISION REQUIRED] |
| Audit logs | Security-relevant actions | [DECISION REQUIRED] |
| Technical logs and telemetry | Must not contain sensitive patient data | [DECISION REQUIRED] |
| Unauthorized-access and abuse indicators | Needed for security monitoring | [DECISION REQUIRED] |
| In-app notifications | Contains scoped operational information | [DECISION REQUIRED] |
| Email delivery metadata | Email excludes patient details | [DECISION REQUIRED] |
| Generated exports | Sensitive and permission-scoped | [DECISION REQUIRED] |
| Report snapshots | Phase 9 requirement | [DECISION REQUIRED] |
| Database backups | Hospital-policy controlled | [DECISION REQUIRED] |
| Blob Storage files | Images/reports target | [DECISION REQUIRED] |
| Integration-outbox events | Future connector input | [DECISION REQUIRED] |

## Policy decisions required

- [DECISION REQUIRED] Identify applicable hospital, legal, regulatory, accreditation, and contractual requirements.
- [DECISION REQUIRED] Approve retention start events, durations, archival rules, and disposal method for every category above.
- [DECISION REQUIRED] Define physical deletion, anonymization, pseudonymization, and soft-deactivation rules.
- [DECISION REQUIRED] Define how deletion/anonymization preserves required aggregate reporting and referential integrity.
- [DECISION REQUIRED] Define legal-hold initiation, release, scope, and audit process.
- [DECISION REQUIRED] Define backup retention, immutable copies if required, restore access, and how expired data is handled in backups.
- [DECISION REQUIRED] Define export/report expiry, revocation, secure disposal, and evidence of deletion.
- [DECISION REQUIRED] Define patient notice, contact consent withdrawal, access/correction/deletion handling, and identity verification.
- [DECISION REQUIRED] Define who can change retention policy and the approval/audit workflow beyond step-up MFA.
- [DECISION REQUIRED] Define purge-job frequency, retry, failure alerting, reconciliation, and audit evidence.
