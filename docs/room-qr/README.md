# Room QR Architecture

**Status:** R1A.1 IMPLEMENTED — R1A.2+ PENDING

**Scope:** governed physical context and Room foundation only

**Baseline:** `feature/room-qr` at `cc473d2607920800a0b49955160e201e95452cec`

## Decision package

- [R1A context and Room foundation](R1A_CONTEXT_AND_ROOM_FOUNDATION.md) — authoritative R1A domain, data, API, lifecycle, compatibility, UI, and future-boundary specification.
- [Hierarchy rules](R1A_HIERARCHY_RULES.md) — physical and organizational relationship matrices, validation, cycles, and lifecycle rules.
- [Historical attribution](R1A_HISTORICAL_ATTRIBUTION.md) — effective-dated revisions and immutable submission snapshots.
- [Authorization scope](R1A_AUTHORIZATION_SCOPE.md) — hybrid context/organizational access and historical-scope evaluation.
- [Test matrix](R1A_TEST_MATRIX.md) — required future unit, integration, HTTP, E2E, localization, and privacy tests.
- [Implementation plan](R1A_IMPLEMENTATION_PLAN.md) — ordered future implementation and deployment sequence.

## Classification

- **Source requirements:** opaque location-specific QR sources; one survey reusable across QR sources; backend RBAC plus row-level scope; permanent response attribution; department/unit/floor/location analysis; multilingual accessible UX; immutable published survey history.
- **Approved owner decisions:** DL-026 through DL-031, DL-046, and DL-051 govern reusable surveys, QR context, opaque public references, hybrid explicit scope, immutable submission context, and effective-dated QR assignment history.
- **R1A recommendation for owner approval:** the detailed model in this package, including `BUILDING`, separate physical containment and organizational ownership, effective-dated context revisions, immutable response context snapshots, and hybrid `CONTEXT` authorization scope.
- **DECISION DEFERRED:** whether a distinct `WARD` context type is ever required. Existing `UNIT` remains the transitional organizational compatibility type.

## Scope boundary

R1A.1 implements only the governed physical hierarchy foundation: `BUILDING`, mutation-time physical containment validation, complete cycle prevention, effective-dated context revisions, initial revision backfill, and legacy read compatibility. R1A.2 and later work remains pending, including Room ownership, immutable response context snapshots, `CONTEXT` authorization, the Room QR landing experience, and `FacilityIssue`. No Azure resource or deployment is part of R1A.1.
