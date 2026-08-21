# Room QR Architecture

**Status:** R3 FACILITY ISSUE CORE IMPLEMENTED

**Scope:** governed physical context, Room ownership, and historical response attribution

**Baseline:** `feature/room-qr` at `cc473d2607920800a0b49955160e201e95452cec`

## Decision package

- [R1A context and Room foundation](R1A_CONTEXT_AND_ROOM_FOUNDATION.md) — authoritative R1A domain, data, API, lifecycle, compatibility, UI, and future-boundary specification.
- [Hierarchy rules](R1A_HIERARCHY_RULES.md) — physical and organizational relationship matrices, validation, cycles, and lifecycle rules.
- [Historical attribution](R1A_HISTORICAL_ATTRIBUTION.md) — effective-dated revisions and immutable submission snapshots.
- [Authorization scope](R1A_AUTHORIZATION_SCOPE.md) — hybrid context/organizational access and historical-scope evaluation.
- [Test matrix](R1A_TEST_MATRIX.md) — required future unit, integration, HTTP, E2E, localization, and privacy tests.
- [Implementation plan](R1A_IMPLEMENTATION_PLAN.md) — ordered future implementation and deployment sequence.
- [R1B administration implementation](R1B_ROOM_ADMINISTRATION.md) — responsive physical hierarchy, Room ownership, QR status, localization, accessibility, authorization, and verification evidence.
- [R2 public Room landing](R2_PUBLIC_ROOM_LANDING.md) — privacy-safe anonymous Room descriptor, capability foundation, localized patient landing, legacy Survey reuse, and medical-safety boundary.
- [R3 Facility Issue workflow](R3_FACILITY_ISSUE_WORKFLOW.md) — separate operational aggregate, immutable occurrences/location attribution, concurrency-safe deduplication, public reporting, and scoped staff queue.
- [R3A independent Room QR placement](R3A_INDEPENDENT_ROOM_QR_PLACEMENT.md) — Survey-optional physical placement, compatibility backfill, and Facility Issue-only Room QR operation.
- [R4 bulk Room and QR provisioning](R4_BULK_ROOM_QR_PROVISIONING.md) — bounded preview/confirm Room creation and optional-Survey Room QR provisioning.

## Classification

- **Source requirements:** opaque location-specific QR sources; one survey reusable across QR sources; backend RBAC plus row-level scope; permanent response attribution; department/unit/floor/location analysis; multilingual accessible UX; immutable published survey history.
- **Approved owner decisions:** DL-026 through DL-031, DL-046, and DL-051 govern reusable surveys, QR context, opaque public references, hybrid explicit scope, immutable submission context, and effective-dated QR assignment history.
- **R1A recommendation for owner approval:** the detailed model in this package, including `BUILDING`, separate physical containment and organizational ownership, effective-dated context revisions, immutable response context snapshots, and hybrid `CONTEXT` authorization scope.
- **DECISION DEFERRED:** whether a distinct `WARD` context type is ever required. Existing `UNIT` remains the transitional organizational compatibility type.

## Scope boundary

R1A.1 implements the governed physical hierarchy foundation. R1A.2 adds effective-dated single-primary Room ownership and immutable response context snapshots. R1A.3 adds opt-in `CONTEXT` scope and historical authorization. R1B supplies protected administration; R2 supplies the Room landing; R3 supplies the separate FacilityIssue workflow; R3A separates physical QR placement from optional Survey binding. Rich assignment/routing, SLA escalation, external notifications, HIS/asset integration, bulk Room/QR work, and Azure deployment remain pending.
