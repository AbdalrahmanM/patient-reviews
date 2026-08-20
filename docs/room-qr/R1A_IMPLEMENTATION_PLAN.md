# R1A Implementation Plan

**Implementation status:** R1A FOUNDATION IMPLEMENTED (R1A.1–R1A.3). Room landing/issue work remains pending.

## 1. Approval gate

The finalized R1A architecture package authorizes the implemented R1A.1 and R1A.2 slices. Any change to the approved architecture/security model still requires the appropriate ADR/decision record. `WARD`, shared ownership, landing UX, `CONTEXT` authorization, and `FacilityIssue` remain outside R1A.2.

## 2. Ordered implementation

1. **Contracts and domain rules:** add `BUILDING`, context revision/ownership/snapshot contracts, matrix validation, typed errors, and no-`any` unit tests.
2. **Additive migration:** add enum value, revision/ownership/snapshot tables, indexes, restrictive foreign keys, range/exclusion constraints, and deferred cycle trigger. Seed initial revision rows from existing contexts without retyping data.
3. **Repository transaction layer:** implement effective/as-of reads, deterministic aggregate locks, serializable cycle traversal, revision commands, ownership commands, lifecycle guards, snapshot capture, audit/outbox atomicity, and optimistic concurrency. Do not add a root advisory lock unless a concrete uncovered race is first demonstrated and the architecture decision is updated.
4. **Authorization — IMPLEMENTED:** generic opt-in `CONTEXT` retains legacy types; evaluation and FollowUpCase reads use immutable snapshot owner/ancestry attribution, while legacy rows retain pinned binding fields.
5. **Administration API:** extend generic endpoints and add explicit reparent/ownership/lifecycle commands plus optional hierarchy projection.
6. **R1B UI (separate approved task):** implement accessible responsive TR/AR/EN/RTL tree and detail management. R1A backend can ship before R1B only if old clients tolerate additive fields/types.
7. **Compatibility verification:** compare legacy and new query results for Pilot Bölümü, legacy Unit/Location, QR history, responses, and evaluation authorization.
8. **Closure:** run all required gates, update traceability/status/changelog/migration review, and obtain owner review before deployment.

## 3. Migration and deployment risk

Overall risk is **medium-high** because context history and authorization are cross-cutting, despite an additive schema.

Safe ordering is database expansion -> backward-compatible API/repository -> authorization predicates -> Web UI. The migration must run before code that writes revisions/snapshots. Old code must continue to read compatibility columns during a rolling deployment; new code dual-reads but must not dual-authorize inconsistently.

The structural initial-revision backfill is required and deterministic. No semantic backfill of Buildings, Rooms, legacy QR context, response snapshots, or authorization assignments is automatic. If operational data needs those mappings, use a separately reviewed, idempotent dry-run tool that reports unresolved/ambiguous records, requires explicit mapping input, writes audit evidence, and never guesses.

Pilot compatibility risks are enum parsing, stricter parent validation, changed scope joins, and snapshot requirements. Gate rollout with a production-like database copy containing synthetic or approved sanitized legacy shapes and compare counts/access decisions before activation.

Once the additive migration stores revisions/snapshots, rollback by dropping tables/enum values is unsafe and not supported. Code rollback is possible only while compatibility columns remain populated and new writes are paused/compatible. Prefer forward fixes with additive corrective migrations; never rewrite historical responses, bindings, or snapshots.

## 4. Acceptance and non-goals

R1A implementation is accepted only when every invariant in the linked specifications and test matrix is proven, authorization/privacy review is complete, and repository gates pass. It must not include Azure changes, database data manipulation outside the reviewed migration/backfill, public landing behavior, `FacilityIssue`, clinical escalation, `WARD`, or a new canonical staff role.
