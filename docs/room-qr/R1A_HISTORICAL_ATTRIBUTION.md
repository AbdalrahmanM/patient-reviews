# R1A Historical Context Attribution

## 1. Required guarantee

A response accepted in 2026 from Room 303 must still report Hospital, Building, Floor, Room, and the operational owner when one existed at submission, even after a 2027 rename, reparent, renumbering, ownership change, or deactivation.

Pinning `QrSource`, `QrSourceBinding`, and `SurveyVersion` alone does not meet this guarantee because current context labels and ancestry are mutable.

## 2. Recommended hybrid

Use effective-dated context revisions as the authoritative history of administrative context configuration and create a compact immutable response snapshot inside the response-acceptance transaction.

- **Context revisions** answer what administrators configured, when it became effective, and how the governed hierarchy changed. They are the authority for current and general as-of context administration.
- **Response snapshots** are event evidence: they answer which organizational and physical attribution the server applied to one accepted submission. They are written only by response acceptance, are never edited through context administration, and must not become a second independently managed context model.

Versions alone would make every historical report depend on temporal joins and continued revision integrity. Snapshots alone would not provide a governed administrative history. The hybrid provides both without giving snapshots an independent lifecycle.

If revision history and a response snapshot ever disagree, the response snapshot is authoritative for that submission's attribution and historical authorization/reporting. The mismatch is an integrity anomaly to audit and investigate; it must not trigger automatic snapshot repair or historical rewriting.

## 3. Persisted model

`SurveyResponseContextSnapshot`:

- `id`, unique restrictive `survey_response_id`;
- `captured_at` equal to the authoritative response receipt time;
- nullable `ownership_assignment_id` when the submitted context is a Room;
- `schema_version` for future snapshot evolution.

The snapshot does not repeat `qr_source_id`, `qr_source_binding_id`, or `survey_version_id`; those are already immutably pinned by `SurveyResponse` and can be joined through `survey_response_id`.

`SurveyResponseContextSnapshotNode` contains one row per applicable role:

- `snapshot_id`;
- `role`: `HOSPITAL`, `BUILDING`, `FLOOR`, `ROOM`, `SERVICE_POINT`, `PRIMARY_OWNER`, or `LEGACY_CONTEXT`;
- `sequence` for deterministic physical root-to-leaf ordering;
- nullable restrictive `context_id` and `context_revision_id` references;
- `context_reference` (stable opaque administration UUID), `context_type`, and immutable `machine_code` snapshot;
- `display_code`, `name_tr`, `name_ar`, and `name_en` snapshots.

`context_revision_id` identifies the effective administrative version; `captured_at` supplies the effective timestamp. Constraints require one node per `(snapshot_id, role)` and one sequence per snapshot. The display path is derived from ordered physical nodes in the requested locale; do not duplicate three preformatted paths. Owner reference/type/machine code/localized display identity is stored as the `PRIMARY_OWNER` node and linked to the effective ownership assignment.

This is the minimum payload: stable context references and types, immutable machine codes, localized/display identities needed to render the historical record, ordered physical ancestry, the one effective organizational owner, and the effective timestamp/revision references. It copies no active flags, audit metadata, current children, QR lifecycle state, permissions, contact data, or other unrelated mutable context configuration.

For legacy QR bindings without `contextId`, create `LEGACY_CONTEXT` nodes from the existing department/unit/floor/location references that resolve at submission. Preserve unresolved opaque legacy references in typed snapshot nodes without inventing names. Acceptance must not mutate the legacy binding.

## 4. Capture algorithm

Within the existing atomic response-acceptance transaction:

1. Resolve and lock the effective QR binding.
2. Resolve its governed Room/context and the context revisions effective at `receivedAt`.
3. Traverse the physical ancestry to Hospital, rejecting a new R1A Room binding if the chain is incomplete, inactive, invalid, or cyclic.
4. Resolve the optional effective primary owner for a Room without inferring one when absent.
5. Insert response, snapshot header, ordered nodes, answers, optional `FollowUpCase`, audit/outbox records, and duplicate guard atomically.

Any required snapshot failure rejects the response; there is no “current labels later” fallback for new R1A Room bindings. Existing legacy bindings retain their approved compatibility path and snapshot whatever resolvable legacy attribution exists.

Response and snapshot rows are application-immutable and protected by database UPDATE/DELETE rejection triggers consistent with response immutability. Foreign keys are restrictive. Historical reads and exports use snapshot nodes, not current context joins.

## 5. Change semantics

- Rename/relabel: create a context revision; prior snapshots remain unchanged.
- Reparent: create a revision after cycle validation; prior ancestry nodes remain unchanged.
- Ownership change: end/open assignments atomically; prior `PRIMARY_OWNER` nodes remain unchanged.
- Deactivation/reactivation: changes current availability only; historical snapshots remain queryable.
- Room replacement/renumbering: create a new Room identity and new QR source where required; never rewrite old snapshot references.

The snapshot contains no patient identity, department details in URLs, or client-visible diagnostics. Public APIs return only the minimal localized descriptor needed by an approved later landing contract; protected staff APIs apply scope before selecting snapshot data.
