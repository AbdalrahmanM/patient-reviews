# R1A — Governed Physical Context and Room Foundation

## 1. Decision and scope

**Recommendation requiring owner approval:** model physical containment independently from organizational ownership.

Physical containment is:

`HOSPITAL -> BUILDING -> FLOOR -> ROOM -> optional SERVICE_POINT`

Operational ownership is a separate effective-dated assignment from a `ROOM` to exactly one primary `DEPARTMENT`, `CLINIC`, or `UNIT`. A department is not a physical container: departments can operate across floors/buildings, and a room can change operational owner without physically moving.

R1A establishes trusted Room identity, hierarchy, history, ownership, administration boundaries, and scope resolution. It does not implement a public landing page, facility reporting, or clinical/emergency behavior.

## 2. Governed context types

The future governed enum is additive:

`HOSPITAL`, `BUILDING`, `DEPARTMENT`, `CLINIC`, `FLOOR`, `ROOM`, `SERVICE_POINT`, `UNIT`, `LOCATION`.

- `BUILDING` is **required for R1A** because hospital-to-floor alone cannot distinguish repeated floor labels across buildings or preserve a complete room path.
- `UNIT` remains a supported organizational-owner and legacy scope type.
- `LOCATION` remains readable and bindable for legacy records, but new Room modeling must use the typed physical chain. New generic `LOCATION` creation is compatibility-only and disabled in the normal R1B UI.
- `WARD` is **DECISION DEFERRED**. R1A must not add it. `UNIT` may represent an existing ward-like operational grouping during transition, without redefining every Unit as a ward.
- Legacy enum values and rows are never removed or silently retyped.

## 3. Identity and naming

Each context has four distinct identities:

| Identity                  | Rule                                                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Internal database ID      | UUID primary key; repository-internal only.                                                                               |
| `administrationReference` | Opaque UUID exposed only to protected administration contracts; immutable.                                                |
| `machineCode`             | Language-independent, globally unique, normalized code such as `room_a_3_303`; immutable after creation and never public. |
| Display code/name         | Effective-dated localized presentation, such as `303`; never used as a public or database identity.                       |

`QrSource.publicSourceReference` remains an independent server-generated opaque random value in the public URL. It must never contain room, department, floor, building, patient, or internal identifiers.

The safest practical room-number rule is uniqueness within the effective physical `FLOOR`, not hospital- or building-wide. The normalized `displayCode` must be unique among simultaneously effective `ROOM` revisions under the same floor. This supports common repeated numbering across buildings while preventing two active “303” rooms on one floor. `machineCode` remains globally unique.

## 4. Mutability and history

| Field                                  | Rule                                                                                                                                                      |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IDs and `machineCode`                  | Immutable from creation. A coding error is corrected by deactivating and replacing the context unless an owner-approved pre-use repair procedure applies. |
| `type`                                 | Immutable after creation. No in-place Room-to-Floor or legacy-type conversion.                                                                            |
| Localized names and Room `displayCode` | Effective-dated through a new revision; all TR/AR/EN values required.                                                                                     |
| Physical parent                        | Effective-dated through a new revision after hierarchy/cycle validation.                                                                                  |
| Primary organizational owner           | Effective-dated in its own assignment history.                                                                                                            |
| Active state                           | Mutable by explicit deactivate/reactivate commands; lifecycle evidence is retained.                                                                       |

Changing the label of the same physical space (for example correcting “Room 303” spelling) is a new revision of the same Room. Changing `Room 303` to `Room 305` is a new Room context when it represents a different physical room or renumbered physical identity; the old Room is deactivated and retained. Only a documented display-label correction for the same physical space may revise the display code in place, and historical snapshots still retain the prior value.

## 5. Additive database proposal

### Required for R1A

1. Add `BUILDING` to `GovernedContextType`.
2. Keep `GovernedDistributionContext` as stable identity and retain existing `parent_id`, localized names, and legacy fields during compatibility rollout.
3. Add `GovernedContextRevision`:
   - `id` UUID primary key;
   - `context_id` restrictive foreign key;
   - `revision` positive integer, unique with `context_id`;
   - `display_code`, `name_tr`, `name_ar`, `name_en`;
   - `physical_parent_context_id` nullable restrictive foreign key;
   - `effective_from`, nullable `effective_to` (`effective_to > effective_from`);
   - `created_by_id`, `created_at`, and governed change reason.
4. Add `ContextOwnershipAssignment`:
   - `id`, `room_context_id`, `owner_context_id`;
   - owner type constrained to `DEPARTMENT`, `CLINIC`, or `UNIT` by service plus database trigger;
   - `effective_from`, nullable `effective_to`, reason, actor, timestamps;
   - no overlapping effective interval per Room; only one current primary owner.
5. Add `SurveyResponseContextSnapshot` (one-to-one with response) and `SurveyResponseContextSnapshotNode` as specified in [historical attribution](R1A_HISTORICAL_ATTRIBUTION.md).
6. Add an optimistic `version` check to all context identity/lifecycle commands and use existing context `version` as the aggregate concurrency token.
7. Index current hierarchy reads on `(physical_parent_context_id, effective_to, context_id)`, effective lookups on `(context_id, effective_from, effective_to)`, ownership on `(owner_context_id, effective_from, effective_to)`, and snapshot authorization on `(context_type, context_reference)` plus `(role, context_reference)`.
8. Enforce partial uniqueness for one open revision per context and one open ownership assignment per Room; use PostgreSQL exclusion constraints on `tstzrange` to prevent interval overlap.
9. Use restrictive foreign keys. No context, revision, ownership, snapshot, binding, or response cascade delete.
10. Add database cycle protection as defined in the hierarchy specification.

The first migration may seed one initial revision from each existing context row without changing IDs or QR bindings. That controlled structural backfill is required for revision adoption; semantic reclassification or reconstruction of missing Building/Room ancestry is not automatic.

### Compatibility columns

Existing `GovernedDistributionContext.parentId`, names, and `departmentReference`, plus legacy fields on `QrSourceBinding`, remain readable during the rollout. New writes use revisions and ownership assignments. Compatibility columns are not dropped in R1A; later removal requires usage evidence, an approved plan, and a separate migration.

### Future, not R1A

- `FacilityIssue` and its workflow.
- Public Room landing descriptors/actions.
- Secondary or shared Room ownership.
- `WARD`.
- Visit tokens, HIS connectors, indoor mapping, asset/bed modeling, or destructive legacy-column removal.

## 6. Administration API contract

Retain the generic administrative resource; do not create Building/Floor/Room CRUD duplicates:

- `GET /api/v1/admin/organization-contexts` gains filters (`rootReference`, `type`, `active`, `asOf`) and can return a bounded hierarchy projection.
- `GET /api/v1/admin/organization-contexts/:contextReference` returns identity, current revision, owner, status, QR indicator, allowed commands, and `version`.
- `POST /api/v1/admin/organization-contexts` creates Building, Floor, Room, or Service Point with the required typed parent and localized fields.
- `PUT /api/v1/admin/organization-contexts/:contextReference` remains for localized/display edits and requires `expectedVersion`.
- `POST .../:contextReference/reparent` is an explicit command with `newParentReference`, `effectiveFrom`, `reason`, and `expectedVersion`.
- `POST .../:contextReference/ownership` assigns/reassigns the one primary owner prospectively with owner reference, effective time, reason, and `expectedVersion`.
- `POST .../:contextReference/deactivate` and `/reactivate` are explicit audited lifecycle commands with reason and `expectedVersion`.
- `GET /api/v1/admin/organization-context-hierarchy` is an optional read-only optimized tree projection; it does not become a second write model.

All writes are backend-authorized, DTO-validated, transactional, audited, and outbox-backed. A stale version returns a typed `409 CONTEXT_VERSION_CONFLICT`; invalid hierarchy/cycle/period returns a safe `422` code; out-of-scope or unknown references remain non-enumerating. Responses expose administration references, never internal IDs.

## 7. Room QR binding

`QrSourceBinding.contextId` remains the authoritative link from a QR binding to the governed Room identity. No `RoomQr` table is created.

The normal invariant is one physical printed QR permanently associated with one Room identity. Survey-version changes create effective-dated bindings for the same `QrSource` and Room. A physical move to another Room is not an ordinary rebind: retire the old source with `MATERIAL_CONTEXT_MOVE`, create a new source/public reference for the destination, and preserve all old bindings/responses. A context correction is allowed only while the source has never been activated/printed and has no response or immutable binding history; otherwise rotate.

Room deactivation is rejected while any active/suspended non-retired QR source has a current binding to it. Administrators must retire/resolve those sources first. Historical bindings remain untouched.

## 8. R1B UI specification

The future responsive Organization/Locations screen uses a physical tree and detail pane:

```text
Hospital
├── Building A
│   ├── Floor 1
│   │   ├── Room 101
│   │   └── Room 102
│   └── Floor 2
└── Building B
```

The tree supports keyboard navigation, loading/empty/error states, active/inactive cues, and create-child actions limited by the matrix. The detail pane shows localized name/display code, machine code (authorized administration only), physical path, primary department/clinic/unit owner, status, effective dates, QR count/state indicator, revision information, and permitted edit/reparent/deactivate/reactivate commands. Mobile uses drill-in navigation rather than a compressed side-by-side tree. TR/AR/EN labels are managed content; Arabic mirrors layout and interaction direction while codes/numbers remain readable. Confirmation and errors are screen-reader announced and focus-managed.

## 9. Future Room landing compatibility

R1A preserves this future resolution chain:

`opaque QrSource public reference -> current binding -> stable Room context -> localized Room landing descriptor -> Survey | Report Facility / Room Issue`

R1A must therefore keep QR identity independent from survey binding, make Room context resolvable without exposing it in the URL, preserve localized room/path descriptors, and provide reusable snapshot attribution. R1A does not change the current public route or add either landing action.

Future `FacilityIssue` references the stable Room/context and reuses the historical-location attribution pattern. It is a separate domain aggregate and must not reuse `FollowUpCase`, whose approved purpose is low-rating service recovery.

## 10. Medical safety boundary

Room QR reporting is not a nurse call, emergency channel, clinical triage, medication request, or urgent medical escalation. R1A contains no clinical workflow. Every later public Room UX must state this boundary prominently in TR/AR/EN, direct urgent needs to the hospital-approved immediate channel, and never imply monitoring or response-time guarantees that do not exist.
