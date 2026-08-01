# Data Retention

## Status and constraint

The logical privacy and consent records are approved under DEC-013 and DEC-022. No retention duration, disposition schedule, legal-hold procedure, or backup-purge period is approved. All such values remain `[DECISION REQUIRED: DEC-021]`.

## Approved invariants

- Published survey versions are immutable and historical responses remain linked to the exact version answered.
- Each response preserves its resolved submission-time organization and QR context.
- Referential permanence does not authorize indefinite retention of identifiable data.
- `CaseActivity` and `AuditEvent` are append-only through normal application APIs, subject to the future approved privacy/retention workflow.
- Phone numbers are E.164-normalized before authenticated application encryption, masked by default, restricted for plaintext access, and audited on decryption.
- Contact withdrawal disables future contact use and creates an immutable event.
- The encrypted phone enters the future approved deletion/anonymization workflow; non-phone case history may remain only where legally permitted and operationally required.
- Email reports contain no patient details.
- Production backup and service retention settings follow approved hospital policy, not vendor defaults.

## Logical workflow states required

The design supports retention state, access/correction requests, withdrawal, deletion/destruction/anonymization workflow states, and legal-hold compatibility. `PRIVACY_LOGICAL_BASELINE.md` governs these logical requirements. Only synthetic data may be used until the hospital's authorized privacy/legal owner validates the policy set and patient-facing wording.

## Schedule requiring production approval

DEC-021 must approve category, start event, period, archival/disposition action, legal-hold rule, backup treatment, failure handling, purge evidence, and accountable owner for:

- survey templates/versions, responses, answers, reason codes, and free text;
- contact consent/withdrawal evidence and encrypted phone data;
- follow-up cases and case activity;
- audit events, technical logs, abuse indicators, and outbox records;
- notifications, delivery metadata, exports, report snapshots, and Blob artifacts; and
- database backups and recovery copies.

Related production decisions: DEC-020 for exports, DEC-023 for cryptographic operations, DEC-025 for abuse records, DEC-028 for backup/recovery, and DEC-030 for report artifacts.
