# Audit Event Contract - Version 1

## Document control

- Status: Approved logical-design baseline
- Approval date: 2026-08-01
- Governing decision: DEC-024
- Production retention, review cadence, alerting, clock assurance, sink selection, and export controls remain open.

## Architecture

Protected business operations transactionally append an audit event and an outbox delivery record. The outbox supports later delivery to a separate tamper-evident or immutable audit sink. Audit rows are append-only from the application perspective; normal application APIs cannot update or delete them.

## Minimum event envelope

| Field | Rule |
| --- | --- |
| `event_id` | Unique opaque event identifier |
| `schema_version` | Version of this event contract |
| `occurred_at_utc` | UTC occurrence timestamp |
| `actor_type` | Public, staff, system, worker, or approved integration actor category |
| `actor_id` | Opaque internal identifier; no mutable identity claim |
| `action` | Stable governed action identifier |
| `target_type` | Governed target category |
| `target_id` | Opaque internal target identifier |
| `scope_type` | Scope category applied to the action |
| `scope_id` | Opaque scope identifier when applicable |
| `outcome` | Success, denied, failed, or other governed outcome |
| `reason_code` | Safe governed reason when applicable |
| `correlation_id` | Cross-record operation correlation identifier |
| `request_id` | Safe request correlation identifier |
| `authentication_strength` | Authentication/step-up level when applicable |
| `source_channel` | Patient web, staff web, API, Worker, or approved integration channel |
| `allowlisted_safe_metadata` | Schema-controlled metadata containing no prohibited content |

## Required emission behavior

- Emit audit events for sign-in, unauthorized access, authorization changes, survey/question changes, survey publication, QR lifecycle actions, phone decryption, response/report/case export, complaint classification, case status changes, retention changes, provisioning, linking, disablement, and reactivation.
- A protected command and its audit append succeed or fail together.
- Outbox delivery failure does not rewrite or delete the original event.
- Grant, deny, expiry, revocation, and local deactivation are auditable.
- Phone-decryption attempts and outcomes are auditable.
- All exports are scope-filtered before generation and audited.

## Separation from other records

- `CaseActivity` is the business-visible case timeline.
- `AuditEvent` is the security/compliance record.
- Technical telemetry is operational diagnostics.
- One command may create both case activity and audit events with different safe payloads and a shared correlation ID.

## Prohibited payload content

Audit payloads must not contain:

- complete or partial plaintext phone numbers;
- encrypted phone ciphertext;
- patient free-text comments;
- access, refresh, or ID tokens;
- authorization headers or cookies;
- raw session identifiers;
- secrets, cryptographic keys, or passwords;
- raw medical or patient-sensitive content; or
- unrestricted request or response bodies.

## Production gate

This contract clears the logical event envelope and transactional append/outbox architecture. Final retention, tamper-evident sink, access review, alert thresholds, time synchronization assurance, export procedures, and operational ownership remain production decisions.
