# R1A Future Test Matrix

No tests are implemented by this design task. The later R1A implementation is incomplete until the following matrix passes, including negative paths.

| ID    | Level             | Scenario                                               | Required assertion                                                                                           |
| ----- | ----------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| H-01  | Unit/DB           | Hospital -> Building -> Floor -> Room -> Service Point | Valid chain succeeds; full path order is deterministic.                                                      |
| H-02  | Unit/HTTP/DB      | Invalid parent type                                    | Every unlisted matrix edge returns typed 422 and persists nothing.                                           |
| H-03  | Unit/DB           | Direct and indirect cycle                              | Self-parent and A->B->C->A are rejected by service and DB trigger.                                           |
| H-04  | DB concurrency    | Concurrent reciprocal reparent                         | Serializable predicate protection allows no cycle; at least one command aborts safely.                       |
| H-05  | Unit/DB           | Valid reparent                                         | New effective revision created; old interval closed; version/audit/outbox atomic.                            |
| H-06  | HTTP              | Stale reparent/update/deactivate                       | `409 CONTEXT_VERSION_CONFLICT`; no partial history.                                                          |
| M-01  | Unit/DB           | Rename and display correction                          | New revision only; old response snapshot labels unchanged.                                                   |
| M-02  | Unit/DB           | Type/machineCode mutation                              | Rejected after creation; replacement workflow required.                                                      |
| O-01  | Unit/DB           | Assign one Department/Clinic/Unit owner                | One effective primary owner; invalid owner types rejected.                                                   |
| O-02  | DB                | Ownership change/overlap                               | Prior interval closes atomically; overlap constraint rejects races.                                          |
| O-03  | Integration       | Historical ownership                                   | Old response remains scoped to submission owner after reassignment.                                          |
| L-01  | Unit/HTTP/DB      | Room with active QR deactivation                       | Rejected until source is retired/resolved; history unchanged.                                                |
| L-02  | Unit/DB           | Floor/Building with active descendants                 | Rejected; no automatic cascade.                                                                              |
| L-03  | Unit/DB           | Owner deactivation with active Rooms                   | Rejected until Rooms are reassigned/deactivated.                                                             |
| L-04  | Unit/HTTP/DB      | Reactivation                                           | Requires active valid parent, owner for Room, uniqueness, current version; descendants/QRs remain unchanged. |
| Q-01  | Integration       | One survey, multiple Room QR sources                   | Each stable source binds its own Room and same published survey version.                                     |
| Q-02  | Integration       | Survey version rebind                                  | Same Room/source; effective history retained; responses pin exact binding/version.                           |
| Q-03  | Integration       | Physical QR move                                       | Ordinary context change rejected after activation/use; retirement plus new source succeeds.                  |
| A-01  | Integration       | Snapshot capture                                       | Hospital/Building/Floor/Room/owner revision values captured atomically with response.                        |
| A-02  | Integration       | Rename/reparent after response                         | Historical output remains original Room/path/owner.                                                          |
| A-03  | DB                | Snapshot immutability                                  | UPDATE/DELETE and cascading deletion fail.                                                                   |
| A-04  | Failure injection | Snapshot resolution/insert failure                     | Entire response/answer/case/guard/audit/outbox transaction rolls back.                                       |
| S-01  | Policy/DB/HTTP    | Department Manager scope                               | Own-owner snapshots allowed; other owner denied/non-enumerating.                                             |
| S-02  | Policy/DB/HTTP    | Floor `CONTEXT` scope                                  | Descendant Rooms allowed; sibling Floor/Building denied.                                                     |
| S-03  | Policy            | General Manager                                        | Hospital-wide permitted read; structural mutation still denied without permission.                           |
| S-04  | Policy            | Super Admin                                            | Structural command allowed only with required permission/strength/audit.                                     |
| S-05  | Policy            | Doctor data                                            | Physical/owner scope cannot bypass eligible role and doctor-data eligibility.                                |
| C-01  | Integration/E2E   | Pilot Bölümü and existing Department                   | Existing reads, evaluation authorization, and QR operations remain unchanged.                                |
| C-02  | Integration       | Legacy `UNIT`/`LOCATION`                               | Existing contexts/scopes remain readable and match only legacy semantics.                                    |
| C-03  | Integration       | Legacy QR binding/history                              | Nullable generic context and legacy references resolve without mutation.                                     |
| C-04  | Integration/E2E   | Legacy responses                                       | List/detail/case/export attribution and authorization do not regress; snapshot backfill is not assumed.      |
| I-01  | DB                | Room display uniqueness                                | Duplicate normalized display code on same effective Floor rejected; same code on another Floor allowed.      |
| I-02  | Unit/HTTP         | Opaque identities                                      | Public URL contains only random QR reference; APIs never expose DB IDs or internal hierarchy diagnostics.    |
| P-01  | Security/HTTP     | Privacy-safe errors/output                             | No patient data, stack, SQL, internal ID, or unauthorized context existence leaks.                           |
| UX-01 | Component/E2E     | TR/AR/EN                                               | Tree, detail, lifecycle, validation, and safety content are localized without hard-coded patient text.       |
| UX-02 | Component/E2E     | Arabic RTL                                             | Tree disclosure, detail layout, focus order, codes/numbers, errors, and controls remain usable.              |
| UX-03 | Accessibility/E2E | Keyboard/screen reader/mobile                          | Tree semantics, focus, status announcements, confirmation, and drill-in layout pass.                         |

Required verification for the later implementation includes focused unit/integration/E2E suites plus the repository completion gate: formatting, lint, strict typecheck, coverage, build, Prisma validation, Docker configuration, migration review, and clean PostgreSQL migration execution.
