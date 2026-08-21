# R1A Authorization and Data Scope

**Implementation status:** R1A.3 IMPLEMENTED. Existing legacy scopes remain exact; only explicit `CONTEXT` assignments use governed descendant semantics.

## 1. Decision

Use a hybrid model:

1. Add generic `CONTEXT` to `ScopeType` for new governed physical scopes, including Building, Floor, Room, and Service Point.
2. Preserve `FLOOR`, `LOCATION`, `UNIT`, and all existing scope values/contracts for backward compatibility.
3. Derive descendant physical access from the governed context graph.
4. Derive Department Manager access from effective Room ownership, and evaluate historical responses against the immutable submission snapshot.
5. Retain exact `QR_SOURCE` and `OBJECT` scopes for exceptional narrow assignments.

A separate `ROOM` scope would cause enum growth for each context type and duplicate hierarchy rules. `CONTEXT` is the durable scope anchor, while typed legacy scopes continue to work.

## 2. Evaluation rules

The existing same-assignment permission-plus-scope rule and explicit-deny precedence remain unchanged. Scope is always enforced in backend queries, aggregates, exports, jobs, cases, and future issues.

| Principal/scope                                       | R1A behavior                                                                                                                                                                      |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SUPER_ADMIN`                                         | Structural administration only with the applicable canonical permissions; global access does not bypass step-up/audit requirements.                                               |
| `GENERAL_MANAGER` with `GLOBAL`/hospital coverage     | Hospital-wide authorized read, including all Room snapshots; remains read-only for structure unless separately granted an approved management permission.                         |
| `DEPARTMENT_MANAGER` with `DEPARTMENT X`              | May read permitted responses/cases whose submission snapshot `PRIMARY_OWNER` is X. Current reassignment does not remove or grant historical access retroactively.                 |
| Future floor-responsible staff with `CONTEXT Floor 3` | May read permitted records whose snapshot contains Floor 3 or a descendant Room/Service Point. This does not grant every department’s doctor data or override doctor eligibility. |
| Future unit-responsible staff with `UNIT X`           | May read permitted records whose submission owner is Unit X, subject to permission and doctor-data restrictions. No new canonical role is required.                               |
| Exact `CONTEXT Room 303`                              | Covers that Room and its Service Points only, not sibling rooms or the owning department’s other rooms.                                                                           |

For current administrative resources, descendant membership is evaluated as-of now. For responses, FollowUpCases, reports, exports, and future `FacilityIssue` historical views, membership is evaluated from the immutable event/submission snapshot. This prevents ownership/reparent changes from rewriting access history.

## 3. Query and policy contract

- Resolve `CONTEXT` references to active governed identities at assignment administration time; reject unknown/invalid types.
- Materialize authorized context IDs/snapshot references through bounded recursive queries or an approved closure/read model maintained transactionally. Do not authorize by parsing machine codes or display paths.
- Apply organizational owner and physical descendant predicates before pagination, aggregation, or export.
- Preserve the rule that Floor/location alone never overrides organizational restrictions for doctor data. Required permission, assignment scope, doctor eligibility, and no explicit deny all remain necessary.
- Deny closed on missing/cyclic/ambiguous context, missing new Room snapshot, stale assignment, or unsupported legacy mapping.
- Audit unauthorized attempts with safe identifiers only; return non-enumerating errors.

## 4. Compatibility

The following are normative backward-compatibility invariants:

- Existing `ORGANIZATION`, `DEPARTMENT`, `UNIT`, `FLOOR`, `LOCATION`, `QR_SOURCE`, and `OBJECT` assignments continue their current exact/intersection semantics unless a separately approved migration deliberately changes an assignment.
- Merely adding `CONTEXT` creates no assignment and never silently broadens any existing user's access. No role, permission, or scope migration occurs in R1A documentation or implicitly at implementation deployment.
- All ancestry-based access is derived server-side from governed references/snapshots. Clients cannot submit an ancestry path, machine code, or owner claim that grants access.
- Physical ancestry and organizational ownership are independent authorization dimensions. A physical ancestor does not imply department ownership, and an organizational owner does not imply access to every Room on the same Floor.
- Department Manager Room visibility is derived through the effective organizational owner for current Room administration and the immutable submission owner for historical records, never merely through physical parentage.
- When report/submission-time owner evidence is absent, no Department scope matches; physical ancestry remains available only to independently authorized global or explicit context scope and never manufactures organizational access.
- General Manager/global access still requires the existing explicit permission assignment and applicable `GLOBAL`/hospital scope; the role label alone grants nothing.
- Structural administration remains separately permissioned and is not implied by read access, `CONTEXT` scope, organizational ownership, or physical ancestry.
- Missing, cyclic, ambiguous, inactive where activity is required, or otherwise unsafe ancestry resolution denies by default and returns a non-enumerating error. A valid ownerless snapshot is not malformed, but it yields no Department/Unit attribution.

Legacy `FLOOR` and `LOCATION` assignments therefore continue their current exact/intersection semantics until explicitly migrated. Existing `UNIT` and `DEPARTMENT` scopes continue to match legacy binding fields and existing responses. New Room-aware queries union the legacy predicate with the snapshot predicate without broadening either. No assignment backfill is required for R1A deployment.

An optional later controlled migration may create equivalent `CONTEXT` assignments only after owner review of every mapping. It must be auditable, idempotent, and comparison-tested; R1A does not perform it.
