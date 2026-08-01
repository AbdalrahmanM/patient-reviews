# Acceptance Criteria - Version 1 Baseline

## Status

Approved Phase 0 requirements acceptance baseline. These criteria clear system design; production/pilot criteria that depend on open decisions are not yet passable.

## Governance and architecture

- `SRS_V1.md` is the approved baseline and the DEC-001 precedence rule is recorded.
- The system remains a pnpm Modular Monolith with one Next.js web application, modular NestJS API, separate Worker, PostgreSQL/Prisma persistence, and Azure target.
- No Version 1 exclusion is implemented or added to scope.

## Survey, QR, and response

- Only `SUPER_ADMIN` can create/edit/publish/withdraw surveys and manage QR sources.
- Each template enforces one draft and one active published version; published versions are immutable and rollback publishes a new version.
- Publication evidence contains the DEC-009 fields and audit correlation.
- Every response references the exact version and captures immutable department/unit/floor/location/QR context.
- QR assignments are effective-dated; relinking is prospective; unsafe/materially moved codes rotate; invalid/deactivated resolution is generic and localized.
- QR entropy/collision values are not accepted until DEC-025 is approved.
- When any rating is <=3, both the free-text explanation and separate structured reason are required.
- Free text passes both 4-word and 20-normalized-character defaults and the 1000-character maximum using the DEC-008 normalization rules; client/backend agree and backend wins.
- Structured reasons are translated/versioned, include `Other`, are stored with response/case, and do not replace or alter free text.
- One qualifying response creates one case atomically, priority uses its lowest rating, and all triggering answers are referenced.

## Case lifecycle

- Only transitions listed in `CASE_LIFECYCLE_V1.md` succeed.
- Closing requires an authorized user and resolution summary; reopening requires an authorized user and reason.
- Assignment is not a status.
- Complaint classification is separate, authorized, scoped, and audited.
- Every transition appends CaseActivity; security-relevant commands also append a separate safe AuditEvent.

## Authorization and identity

- Backend authorization requires permission, active assignment, authorized scope, doctor eligibility when applicable, and no explicit deny.
- Expired/revoked assignments and locally disabled users receive no access immediately at the logical layer.
- Doctor details are available only to eligible `SUPER_ADMIN`, `GENERAL_MANAGER`, and `CHIEF_MEDICAL_OFFICER` assignments.
- QPE and Department Manager cannot obtain doctor details through case/report access.
- `phone.decrypt` works only for an explicitly granted eligible SA/scoped DM/scoped QPE user with scope, step-up, and audit.
- Survey/QR/user/role/permission/settings management is Super-Admin-only.
- All response/report/case exports are scope-filtered and audited.
- Entra subject resolution uses configured tenant plus immutable object ID; mutable claims do not authorize.

## Privacy, phone, and audit

- Contact is optional and unchecked; phone is collected only for the approved feedback/case follow-up purpose.
- Consent evidence includes request, timestamp, locale, notice version, survey version, and purpose.
- Valid phones are E.164-normalized before authenticated encryption; storage is never plaintext and display is masked.
- Withdrawal disables future contact and appends an immutable event.
- Audit events and outbox records are appended transactionally with protected operations and cannot be updated/deleted through normal APIs.
- Audit payloads contain none of the prohibited fields in `AUDIT_EVENT_CONTRACT_V1.md`.
- Only synthetic data is used until formal hospital privacy/legal validation.

## Metrics and reporting

- All response/case metrics match `METRIC_DICTIONARY_V1.md` across dashboard, API, export, and report jobs.
- Authorization/scope filters apply before aggregation; question versions are not mixed; calculations use full precision and display two decimals.
- UTC storage and Europe/Istanbul daily/monthly boundaries are verified at DST/calendar edges applicable to the zone.
- Common reasons count the patient-selected reason codes; no AI analysis is used.
- True participation/response rate is absent.

## Production and pilot gates

Production/pilot acceptance remains blocked on DEC-017 through DEC-021, DEC-023, DEC-025 through DEC-032. This includes exact identity/session controls, delivery/retry policy, export limits, retention, cryptography, abuse values, Azure/network/resilience, operations, report artifacts, translation/RTL approval, and pilot success criteria.
