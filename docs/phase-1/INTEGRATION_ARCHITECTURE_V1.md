# Integration Architecture - Version 1

## Scope

Version 1 implements the transactional integration-outbox capability and internal event contracts only. HIS, Microsoft Teams, Power BI, SMS/WhatsApp, and per-visit token generation are **out of scope for Version 1**. No connector, credential, endpoint, or external payload is authorized by this design.

## Responsibilities and ownership

The producing business module owns the event meaning and safe payload schema. In the same PostgreSQL transaction as the business mutation, it appends an immutable `IntegrationOutboxEvent`. The Integrations module owns schema registration, delivery-control state, claims/leases, attempts, retries, compatibility validation, and future connector adapters. It must not read producer tables to enrich events after commit.

The Audit module uses a separate audit event plus audit-outbox contract. Integration events are not a substitute for security audit, and technical telemetry is neither.

## Event envelope

| Field | Rule |
| --- | --- |
| `eventId` | Unique opaque identifier; consumer idempotency key |
| `eventType` | Stable governed name such as `SurveyResponseAccepted` |
| `schemaVersion` | Explicit major/minor-compatible contract version |
| `occurredAtUtc` | Producer transaction occurrence time in UTC |
| `producer` | Owning module identifier |
| `aggregateType` / `aggregateId` | Safe opaque internal reference; omit from external form unless contract requires it |
| `correlationId` / `causationId` | Safe operation lineage; never a session or authentication token |
| `partitionKey` | Optional safe ordering key |
| `classification` | Highest payload classification |
| `payload` | Schema-allowlisted, minimized, version-validated fields only |

Patient free text, plaintext or encrypted phone data, authentication/session/idempotency tokens, cookies, secrets, raw request/response bodies, and unrestricted internal metadata are prohibited. A future approved contract may add sensitive content only when the owner explicitly approves purpose, minimum fields, recipients, authorization, privacy/legal basis, retention, encryption, and audit.

## Transaction and delivery lifecycle

```mermaid
sequenceDiagram
  participant M as Producing module
  participant DB as PostgreSQL transaction
  participant W as Worker dispatcher
  participant C as Approved consumer
  M->>DB: business mutation + immutable outbox event
  DB-->>M: commit atomically
  W->>DB: claim available event with bounded lease
  W->>C: deliver versioned envelope with eventId
  alt accepted or duplicate
    C-->>W: success / already processed
    W->>DB: append success attempt and mark delivery complete
  else retryable failure
    C-->>W: safe failure code
    W->>DB: append attempt and schedule approved retry
  else terminal incompatibility or exhausted policy
    W->>DB: append terminal-failure state
    W->>W: raise operational alert under DEC-019/029
  end
```

- Attempt state may change; the original event type, version, occurrence, correlation, and payload never change.
- Delivery uses a claim/lease to prevent concurrent duplication, but consumers still must be idempotent by `eventId`.
- Retry/backoff, maximum attempts, missed-run recovery, and escalation are `[DECISION REQUIRED: DEC-019]` and are not invented here.
- “Dead letter” is a terminal delivery-control state with safe reason and operator workflow, not a mutation of the business event. Exact sink/retention is DEC-019/021/029.
- Consumers persist processed `eventId` or an equivalent atomic idempotency record with their effect.

## Schema versioning and compatibility

1. Schemas are named, versioned, and reviewed by producer and consumer owners.
2. Backward-compatible minor changes may add optional fields with stable meaning. Consumers ignore only explicitly allowed unknown optional fields.
3. Renaming/removing fields, changing units/meaning/classification, or making optional data required is breaking and requires a new major schema version.
4. Producers support an approved overlap window before retiring a contract; the value is decided with the first external connector.
5. A consumer rejects unsupported major versions safely and routes them to terminal operational handling without repeated unsafe processing.
6. Event schemas use normalized identifiers/codes and bounded scalar structures. Arbitrary JSON bags are prohibited.

## Version 1 internal event catalog

| Event | Producer / trigger | Minimum safe payload | Prohibited payload | Intended consumers / transaction / requirements |
| --- | --- | --- | --- | --- |
| `SurveyVersionPublished` | SurveyPublication; successful publish | event/version IDs, template ID, version number, content hash, published UTC, correlation | Full translations/questions unless an explicitly internal contract requires them; publication note | QRSources cache/projection, Integrations registry; same publish transaction; `FR-SURVEY-LC-002`-`007` |
| `QRSourceActivated` | QRSources; source becomes active | QR source ID, assignment ID, effective UTC, template ID, correlation | Public code, department/location names | Public resolution projection; same lifecycle transaction; `FR-QR-008`-`010` |
| `QRSourceRelinked` | QRSources; new effective assignment | source ID, prior/new assignment IDs, effective UTC, rotation-required flag | Public code, names, historical response data | Public resolution projection; same relink transaction; `FR-QR-008`-`011` |
| `SurveyResponseAccepted` | Responses; accepted submission | response ID, exact survey version ID, QR source ID, opaque scope IDs, accepted UTC, synthetic/test flags, low-rating flag, correlation | Answers, ratings unless specifically approved, free text, choice labels, contact state/phone, session/idempotency/network data | Cases/Reports projection/in-app indicator orchestration; same acceptance transaction; `FR-RESP-005`-`006`, `SEC-DATA-013` |
| `LowRatingCaseCreated` | Cases within response acceptance | case ID, response ID, opaque scope IDs, priority, created UTC, correlation | Trigger comments, phone/contact detail, patient text | Notifications/Reports; same atomic acceptance transaction; `FR-LOW-006`-`008`, `FR-CASE-005` |
| `CaseAssigned` | Cases; authorized assignment | case ID, assignee internal user ID, assignment UTC, opaque scope ID, correlation | Assignee email/name, case content, patient detail | Notifications/read projections; same case command transaction; `FR-CASE-003`-`004`, `008` |
| `CaseStatusChanged` | Cases; approved transition | case ID, from/to status, changed UTC, opaque scope ID, correlation | Resolution summary, reopen reason, notes, patient content | Reports/Notifications; same case command transaction; `FR-CASE-006`, `009`-`010` |
| `ContactRequested` | ContactRequests; accepted explicit request | response/case-safe reference, request state, purpose code, requested UTC, correlation | Phone in plaintext/ciphertext/masked form, notice text | Cases authorized workflow; same acceptance/contact transaction; `FR-PATIENT-008`, `SEC-DATA-009` |
| `CaseResolved` | Cases; transition to RESOLVED | case ID, resolved UTC, priority, opaque scope ID, correlation | Resolution summary and notes | Reports/Notifications; same transition transaction; `FR-CASE-006`, `009` |
| `CaseClosed` | Cases; transition to CLOSED | case ID, closed UTC, opaque scope ID, correlation | Closure summary, patient content | Reports/Notifications; same transition transaction; `FR-CASE-006`, `010` |
| `DailyReportGenerated` | Reports/Worker; immutable daily snapshot ready | report run/snapshot IDs, local period, safe authorized scope descriptor ID, artifact-ready flag, classification, correlation | Patient-level rows, patient detail, Blob credential | Notifications; snapshot-ready transaction; `FR-REPORT-001`-`006`, `FR-NOTIFY-003`-`005` |
| `MonthlyReportGenerated` | Reports/Worker; monthly snapshot ready | same fields with local month and definition version | Same prohibitions | Notifications; snapshot-ready transaction; `FR-REPORT-001`-`006` |

## Future boundaries - explicitly not Version 1

| Boundary | Permitted future seam, not an implementation commitment | Required approval before use |
| --- | --- | --- |
| HIS | Versioned connector may consume minimized events or call explicit integration APIs; core transactions never call HIS | Scope decision, data contract, privacy/legal basis, identity/network, retry/reconciliation, ADR if architecture changes |
| Microsoft Teams | May receive non-patient summaries/secure links after recipient and tenant controls | Scope/privacy/recipient approval; DEC-018/019/027/029 as applicable |
| Power BI | May receive governed aggregates/snapshots, never unrestricted database access | Scope, metric/version contract, authorization/row security, export/privacy approval |
| SMS/WhatsApp | May send purpose-limited messages only after channel consent and provider review | New consent/purpose, provider/privacy/security/retention decisions; explicit Version 1 scope change |
| Visit-token generation | May issue one-time visit-bound tokens after authoritative visit context exists | HIS contract, entropy/abuse/privacy lifecycle, scope decision; remains `FR-EXCL-004` |

## Verification obligations

Integration tests must prove atomic event append, rollback without orphan events, duplicate delivery safety, lease recovery, attempt-history preservation, unsupported-version handling, safe terminal failure, event immutability, and automated rejection of prohibited payload fields. Contract tests validate every schema version and consumer compatibility.
