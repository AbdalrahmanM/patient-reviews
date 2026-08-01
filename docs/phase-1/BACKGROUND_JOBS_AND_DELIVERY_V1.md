# Background Jobs and Delivery - Version 1

## Scope and open values

The Worker owns daily/monthly report generation, summary notification delivery, artifact finalization, and outbox dispatch through documented application contracts. Production Cron time, recipients/ownership, retry counts/intervals, report retention, and artifact expiry remain DEC-018/019/021/030.

## Time and period rules

- Store all timestamps in UTC. A report definition uses `Europe/Istanbul` and a pinned time-zone database version where implementation supports it.
- A daily period is the local calendar interval `[00:00 day, 00:00 next day)` converted to UTC instants. A monthly period is `[first day 00:00, first day next month 00:00)`.
- Do not assume 24-hour days or fixed offsets; tests cover time-zone rule changes and calendar boundaries. The run stores local period label, UTC bounds, time zone, cutoff, definition/metric versions, and correlation.

## Job/run state model

```mermaid
stateDiagram-v2
  [*] --> SCHEDULED
  SCHEDULED --> CLAIMED: unique lease acquired
  CLAIMED --> GENERATING
  GENERATING --> SNAPSHOT_READY
  SNAPSHOT_READY --> ARTIFACT_STAGED
  ARTIFACT_STAGED --> READY
  READY --> DELIVERING
  DELIVERING --> COMPLETED
  CLAIMED --> RETRY_WAIT: retryable failure
  GENERATING --> RETRY_WAIT
  ARTIFACT_STAGED --> RETRY_WAIT
  DELIVERING --> RETRY_WAIT
  RETRY_WAIT --> CLAIMED: eligible retry/reclaimed lease
  CLAIMED --> TERMINAL_FAILED: non-retryable/exhausted policy
  GENERATING --> TERMINAL_FAILED
  DELIVERING --> TERMINAL_FAILED
  SCHEDULED --> CANCELLED: authorized cancellation before irreversible effect
```

## Identity, leases, and duplicate prevention

`report_run_id` is opaque; the natural idempotency identity is definition version + local period + authorized scope/recipient-policy version + run purpose. A database uniqueness constraint prevents duplicate scheduled runs. A Worker claims a bounded lease with owner/expiry; another Worker may reclaim only after expiry and must inspect persisted stage. Lease ownership alone is insufficient—snapshot/artifact/delivery steps are individually idempotent.

Manual rerun requires an explicit governed permission still open as DQ-010, reason, scope reauthorization, and audit. It creates a new run referencing the source run; it never overwrites a snapshot.

## Generation, snapshots, and live metrics

Live metric queries compute current authorized results and are not ReportSnapshots. A run fixes cutoff, scope, definition/metric versions, and test/synthetic exclusion. Authorization/doctor eligibility is applied before aggregation. A successful snapshot is immutable; regeneration creates a new snapshot/run. Zero denominators remain `null`. Question metrics preserve exact version grouping.

## Blob/artifact boundary

Generate to a bounded temporary/staged object, validate format/hash/classification, then persist artifact metadata and atomically mark ready. Blob failure never exposes a ready artifact. Storage is private; every access reauthorizes requester and original scope. Expiry, watermark, download rules, formats/lifecycle, and retention are DEC-020/030. Cancellation after snapshot creation preserves evidence and marks later stages cancelled; it does not delete history silently.

## Delivery attempts and partial success

Each recipient/channel has its own delivery record and attempts. One recipient success does not mark other recipients successful. Email contains only a detail-free summary and secure dashboard link—no phone, patient text, response/case identifiers, or unrestricted department detail. Attempts record safe provider code/time/outcome, not message bodies or credentials.

Retry classification distinguishes retryable dependency/timeouts from terminal contract/configuration/authorization failures. Original run/snapshot/event meaning never changes. Terminal state raises an operational alert and requires authorized manual recovery. Exact attempts/backoff/bounce/escalation remain DEC-019.

## Worker restart and crash windows

- Restart before snapshot commit: expired lease is reclaimed and generation restarts safely.
- Crash after snapshot commit: detect existing immutable snapshot and continue artifact stage.
- Crash after Blob upload before DB readiness: verify staged object/hash and finalize or discard under policy.
- Crash after provider delivery before acknowledgment: resend only with stable delivery idempotency key where supported; otherwise reconcile and record possible duplicate without claiming certainty.
- Outbox dispatch uses eventId consumer deduplication and persisted attempt/lease state.

## Audit, telemetry, and recovery

Audit manual rerun, export request/artifact access, report generation outcome, delivery terminal failure, and cancellation. Telemetry covers heartbeat, lease age, queue/backlog age, run stage/duration, dependency latency, attempts, duplicates, terminal failures, and missed-run detection without report content. Correlation IDs span schedule, run, snapshot, artifact, delivery, and outbox.

## Planned tests

Istanbul day/month boundary and DST/time-zone cases; uniqueness/concurrent claims; lease expiry/reclaim; restart at every stage; snapshot immutability; scope-first metrics; doctor eligibility; live/snapshot distinction; staged Blob failure/hash; per-recipient partial success; safe email contract; retry/terminal/manual rerun/cancel; provider acknowledgment ambiguity; outbox replay. Threats: TH-TMP-009..012, TH-REP-004, TH-ID-004/005/007, TH-DOS-004/005.
