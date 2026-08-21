# R1A Hierarchy Rules

## 1. Separate relationship graphs

Physical containment answers “where is this space?” Organizational ownership answers “which operational group owns this Room at this time?” They are never inferred from each other.

For new R1A writes, `physicalParentContextId` exists only on physical types. Room ownership exists only through `ContextOwnershipAssignment`; `departmentReference` is compatibility data, not the new authority.

## 2. Physical parent-child matrix

| Child type      | Allowed parent for new R1A writes | Allowed children        | Root allowed            | Notes                                                                                              |
| --------------- | --------------------------------- | ----------------------- | ----------------------- | -------------------------------------------------------------------------------------------------- |
| `HOSPITAL`      | none                              | `BUILDING`              | yes, and only this type | One tenant may initially have one active Hospital; do not hard-code that as a global schema limit. |
| `BUILDING`      | `HOSPITAL`                        | `FLOOR`                 | no                      | Required R1A addition.                                                                             |
| `FLOOR`         | `BUILDING`                        | `ROOM`, `SERVICE_POINT` | no                      | Direct Hospital-to-Floor creation is rejected for new data.                                        |
| `ROOM`          | `FLOOR`                           | `SERVICE_POINT`         | no                      | Stable physical identity.                                                                          |
| `SERVICE_POINT` | `FLOOR` or `ROOM`                 | none                    | no                      | Supports a desk/zone within a floor or room without inventing another hierarchy level.             |
| `DEPARTMENT`    | none in physical graph            | none in physical graph  | not applicable          | Organizational owner only.                                                                         |
| `CLINIC`        | none in physical graph            | none in physical graph  | not applicable          | Organizational owner only.                                                                         |
| `UNIT`          | none in physical graph            | none in physical graph  | not applicable          | Legacy/transitional organizational owner.                                                          |
| `LOCATION`      | legacy rows only                  | legacy rows only        | legacy only             | New normal UI creation and physical parenting are disabled.                                        |

Existing pilot parent links that do not meet the new matrix are **grandfathered read-only compatibility edges**. They remain visible through a `legacyHierarchy=true` marker and are not rewritten automatically. Editing any such edge requires an explicit controlled normalization plan; unrelated name/status reads continue to work.

All unlisted combinations are invalid. The API rejects them before persistence with `INVALID_CONTEXT_PARENT_TYPE`, a safe localized message, and an audited failed administrative attempt. It does not silently coerce types or detach a parent.

## 3. Organizational ownership matrix

| Owned type           | Allowed primary owner types    | Cardinality                                                                                                                    |
| -------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `ROOM`               | `DEPARTMENT`, `CLINIC`, `UNIT` | Zero or one effective primary owner. Ownership is governed but is not a prerequisite for activation, QR placement, or binding. |
| Other physical types | none in R1A                    | No inferred or cascading ownership. Future explicit policy may extend this.                                                    |

Ownership can change prospectively. Closing the prior assignment and opening the next occurs atomically. Overlap is rejected. Secondary/shared ownership is deferred. No owner is inferred from physical ancestry, and a later assignment does not rewrite earlier ownerless evidence.

## 4. Cycle prevention and concurrency

Application validation for create/reparent must:

1. Validate child and parent types and active/effective state.
2. Reject self-parenting.
3. In one transaction, lock the child and proposed parent in deterministic UUID order and use the aggregate version check to serialize competing writes to either identity.
4. Traverse from the proposed parent to the root using a recursive CTE at the command effective time.
5. Reject if the child appears anywhere in that ancestry or if existing corrupt data repeats a node.
6. Create the new effective revision, close the prior revision, increment aggregate version, and append audit/outbox evidence atomically.

Each retained concurrency mechanism protects a distinct race:

- Deterministic row locks plus optimistic versions prevent two commands from concurrently changing the same child or proposed-parent aggregate and prevent lost updates without introducing deadlocks through inconsistent lock ordering.
- `SERIALIZABLE` isolation protects the cross-row write-skew race in which concurrent commands read individually valid ancestry snapshots and attempt `A` under `B` and `B` under `A`. The ancestry predicate reads create a serialization dependency, so PostgreSQL must abort at least one transaction instead of committing the cycle.
- The deferred database constraint trigger checks the final effective graph produced inside each transaction. It protects against application-validation bypass and multi-statement changes within one transaction; it is not relied upon by itself to observe another transaction's uncommitted graph.

The repository retries only a bounded serialization failure after re-reading state and re-running the complete validation. It never retries a stale optimistic version as though the original command succeeded. R1A does **not** require an advisory lock: `SERIALIZABLE` handles the remaining cross-row write-skew race, so a root-wide lock would only duplicate protection and unnecessarily serialize independent hierarchy changes. Advisory locking may be reconsidered only if implementation tests demonstrate a concrete PostgreSQL race not covered by these mechanisms.

Database defense is required because direct SQL or future code could bypass service validation: a deferred constraint trigger invokes a recursive cycle check for affected current/effective physical edges at transaction end. It raises a named constraint violation and aborts the whole transaction. A plain check constraint is insufficient because it cannot detect descendants.

Required rejection examples include `A -> B`, `B -> C`, then `A` under `C`; simultaneous `A` under `B` and `B` under `A`; and a prospective interval that creates a cycle only at its future effective time.

## 5. Deactivation

Deactivation is fail-safe and never cascades:

- `ROOM`: reject while it has active child Service Points, an effective primary owner transition that would become invalid, or any active/suspended non-retired QR source currently bound to it.
- `FLOOR`: reject while any active Room or Service Point descendant exists, or any active QR targets it or an active descendant.
- `BUILDING`: reject while any active Floor/Room/Service Point descendant exists, or any active QR targets it or a descendant.
- `HOSPITAL`: reject while any active physical descendant exists or any current active QR exists in its tree; major-structure step-up and explicit authorization remain required.
- `SERVICE_POINT`: reject while an active/suspended non-retired QR is currently bound to it.
- `DEPARTMENT`/`CLINIC`/`UNIT`: reject while it is the current primary owner of an active Room. Reassign/deactivate Rooms first; never orphan them automatically.

Historical descendants, ownership intervals, QR bindings, responses, and snapshots remain. No delete or cascading status update occurs.

## 6. Reactivation

Reactivation is allowed for `HOSPITAL`, `BUILDING`, `FLOOR`, `ROOM`, and `SERVICE_POINT` when:

- its current/effective physical parent is active (except root Hospital);
- the hierarchy passes the type and cycle matrix;
- all required localized names and Room display code are valid;
- any optional effective Room owner is active and satisfies the ownership matrix;
- uniqueness constraints are satisfied; and
- the request carries current `expectedVersion`, reason, permission, step-up when required, audit, and outbox evidence.

Reactivation does not reactivate descendants, ownership, or QR sources. Those require separate commands. Legacy `LOCATION`/`UNIT` reactivation remains available only through the existing compatibility administration path and must not manufacture R1A ancestry.
