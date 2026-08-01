# Audit and Monitoring Design - Version 1

## Separation of records

| Record | Purpose | Mutability/access | Prohibited content |
| --- | --- | --- | --- |
| AuditEvent | Security/compliance fact for protected action/outcome | Application append-only; `audit.read` Global; access/export audited | Phone/ciphertext, patient free text, tokens/cookies/session IDs, raw bodies |
| CaseActivity | Authorized business-visible case timeline | Append-only through case commands; object-scoped | Unnecessary duplicated patient/contact data |
| TechnicalTelemetry | Health, performance, dependency, error diagnostics | Operational store/access/retention DEC-021/029 | Sensitive business content and unrestricted identifiers |
| SecurityAlert | Actionable detection referencing safe event/metric IDs | Restricted operations workflow; acknowledgment/history retained | Raw sensitive payloads |
| IntegrationOutboxEvent | Immutable versioned business event meaning | Producer transaction; delivery state separate | Prohibited integration payloads in Phase 1A contract |
| AuditOutboxEvent | Delivery instruction for AuditEvent | Retry/terminal state separate; original AE immutable | Duplicated sensitive event body |

## Transactional append and identifiers

A protected business mutation and its required AuditEvent/AuditOutbox append succeed or fail together. Event delivery failure never changes the audit fact. Request IDs are created/validated at ingress and correlation IDs span business, CA, AE, outbox, job, and telemetry records; neither is a session/token. Actor/target/scope IDs are opaque internal identifiers. Authentication strength is a governed category. Safe metadata is schema-allowlisted per action; arbitrary request/response JSON is forbidden.

## Version 1 audit-event catalog

Every row permits outcomes `SUCCESS`, `DENIED`, and `FAILED` where meaningful. Required permission is the operation permission; public/system events use `N/A` and a governed actor type. All rows require safe request/correlation identifiers and tests for emission, rollback, append-only behavior, and prohibited fields.

| Action identifier | Trigger / actor / target | Safe metadata | Owner / transaction / permission | Planned tests |
| --- | --- | --- | --- | --- |
| `identity.sign_in` | Sign-in outcome; staff/publicly unresolved; InternalUser/identity link | provider category, auth strength, safe reason | Identity; after/bound to session/link result; N/A | issuer/tenant/success/failure/redaction |
| `identity.user_provisioned` | JIT create/link; system/staff; user | link type, configured tenant category | Users; user+link+AE atomic; N/A | concurrency/rollback |
| `identity.user_disabled` / `reactivated` | Admin lifecycle; staff; user | prior/new state, policy version | Users; mutation+AE atomic; `user.manage` | step-up/revocation/emission |
| `authorization.assignment_granted` / `revoked` / `expired` | Assignment lifecycle; staff/system; assignment/user | role code, typed safe scope IDs, effective interval | Users; mutation+AE; `permission.assign` | deny/expiry/no sensitive claims |
| `authorization.deny_changed` | Explicit deny create/revoke; staff; deny/user | permission code, typed safe scope, interval | Users; atomic; `permission.assign` | precedence/emission |
| `authorization.doctor_eligibility_changed` | Eligibility lifecycle; staff; user | state/interval | Users; atomic; `permission.assign` | independent eligibility |
| `authorization.access_denied` | Protected denial; staff/public/system; safe target category | required permission, scope type, safe reason | Authorization; no business mutation; N/A | cross-scope/BOLA/redaction |
| `survey.template_changed` | Create/draft/question/translation mutation; staff; template/version | action, version number, locale/code only | Surveys; atomic; applicable `survey.*` | every mutation/rollback |
| `survey.version_published` / `withdrawn` | Lifecycle; staff; version | version, content hash, source version, action | Publication; mutation+record+AE/outboxes; `survey.publish` | immutability/hash/failure |
| `qr_source.created` / `activated` / `relinked` / `deactivated` / `rotated` | QR lifecycle; staff; source | assignment IDs, effective UTC, reason code, never public code | QRSources; lifecycle+AE/outbox; `qr_source.manage` | history/no-code/redaction |
| `response.export_requested` / `completed` / `failed` | Staff export; staff/worker; export run | format, approved filters hash, row-count band, artifact ID | Reports; request/outcome transactions; `response.export` | scope/step-up/payload |
| `report.export_requested` / `artifact_accessed` | Staff report/export; actor; run/artifact | definition/version/format/scope ID/outcome | Reports; atomic state/AE; `report.export`/`report.read` | reauthorization/download |
| `report.generated` / `delivery_failed` | Worker; report run | period, definition, safe recipient policy ID, failure code | Reports/Notifications; state+AE/event; workload permission | retries/terminal/redaction |
| `phone.decryption_attempted` | Every request/outcome; staff; encrypted-phone/contact record | purpose code, auth strength, safe denial/failure code | ContactRequests; AE before/with outcome; `phone.decrypt` | all factor combinations; no value |
| `contact.withdrawn` | Consent withdrawal; staff/system; contact request | purpose, notice/evidence version | ContactRequests; state+evidence+AE atomic; governed permission | future-use denial |
| `case.assigned` | Assignment; staff; case | assignee internal ID, safe scope, prior/new assignment IDs | Cases; case+CA+AE+event; `case.assign` | atomic correlation |
| `case.status_changed` | Transition; staff; case | from/to status, no summaries/reasons | Cases; state+CA+AE+event; case command permission | state matrix/redaction |
| `case.complaint_classification_changed` | Classify/correct; staff; case | action/classification code, no note | Cases; classification+CA+AE; DQ-001 permission | authorization/history |
| `audit.events_read` / `exported` | Audit access; staff; audit query/export | filters hash, result-count band, format | Audit; access AE; `audit.read` plus future export control | global scope/no recursion failure |
| `settings.changed` / `retention_changed` | Admin settings; staff; setting | key/category, prior/new version—not secret/value if sensitive | SystemSettings; mutation+AE; settings permission/step-up | secret exclusion/step-up |

## Telemetry and alerting

| Category | Metrics/signals | Alert examples (thresholds DEC-029) |
| --- | --- | --- |
| Health | API/DB/KV/Blob/Entra/email availability, Worker heartbeat, lease age | dependency outage, stuck worker, DB pool exhaustion |
| Performance | latency/error rate by safe route category, query/report duration, payload rejection | sustained latency, timeouts, resource exhaustion |
| Authorization/security | denied access by safe reason/category, tenant denials, step-up failures, decrypt/export attempts | role escalation pattern, cross-scope probing, unusual decrypt/export volume |
| Abuse | invalid QR velocity, duplicate/idempotency conflicts, risk classes, CAPTCHA outcomes | enumeration/bot wave, false-positive spike, provider failure |
| Delivery/outbox | backlog age, attempt counts, terminal failures, duplicate detection | stale lease, terminal event, missed scheduled run |

Application Insights/Log Analytics receives sanitized technical telemetry via OpenTelemetry. It is not the audit sink. Future tamper-evident audit sink selection, retention, review cadence, time assurance, alert ownership, and export procedure remain DEC-021/024/029.

## Verification

Schema allowlist/prohibited-field unit tests; transactional rollback/fault injection; complete action catalog coverage; AE/CA/outbox correlation; append/update/delete denial; audit-read Global scope; audit access recursion handling; telemetry canary scans for phone/free text/tokens; alert routing simulation; outbox delivery/replay. Threats: TH-TMP-007/013, TH-REP-001..004, TH-ID-001/010, TH-PRIV-004.
