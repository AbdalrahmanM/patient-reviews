# R3 — Facility Issue Core and Room Reporting

**Implementation status:** R3 FACILITY ISSUE CORE IMPLEMENTED.

`FacilityIssue` is a separate operational aggregate from `FollowUpCase`. Every anonymous Room QR submission creates an immutable `FacilityIssueOccurrence`; no patient identity is requested or stored. The public endpoint is `POST /api/v1/public/service-points/:publicSourceReference/issues` and returns only `CREATED` or `ADDED_TO_EXISTING`.

## Taxonomy and lifecycle

Categories are `BATHROOM`, `AIR_CONDITIONING`, `ELECTRICITY_LIGHTING`, `BED`, `TV`, `CLEANING`, `FURNITURE`, and `OTHER`. Governed subcategories are intentionally small and category-validated. Medical symptoms, nurse/doctor/medication requests, and emergency assistance are excluded. Operational priority is server-derived: water leaks and electricity/lighting are `HIGH`, TV is `LOW`, and all other reports are `NORMAL`.

The controlled transition matrix is `NEW → ACKNOWLEDGED → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED`, with the practical variants `ACKNOWLEDGED → IN_PROGRESS` and cancellation/duplicate classification from documented pre-resolution states. `RESOLVED`, `CLOSED`, `CANCELLED`, and `DUPLICATE` release the active deduplication key; reopen is deferred.

## Attribution, deduplication, and security

Creation captures the same normalized R1A historical-attribution roles and revision references: Hospital, Building, Floor, Room, and the effective primary organizational owner when one exists. Owner evidence is nullable and never inferred. Snapshot and occurrence rows are database-immutable. Historical staff scope is evaluated from captured references, not the current mutable Room; absent owner evidence grants no Department attribution.

The active key is Room + category + nullable subcategory across `NEW`, `ACKNOWLEDGED`, `ASSIGNED`, and `IN_PROGRESS`. PostgreSQL enforces it with a partial `UNIQUE NULLS NOT DISTINCT` index. A transaction-scoped advisory lock and bounded serializable retry ensure concurrent first reports produce one issue and two occurrences. This is independent of the Survey browser duplicate cookie.

The exact public mutation has the existing narrow CSRF exemption pattern; staff mutations retain global session CSRF. The endpoint requires an active opaque source, one active Room binding, valid active Room ancestry, category/subcategory validity, and a trimmed plain-text description of at most 500 characters. Source/IP rate limiting permits ten attempts per minute and is abuse control only, not domain deduplication.

## Staff operations and deferred scope

The localized staff route `/[locale]/staff/facility-issues` provides status filtering, report counts, immutable location display, issue detail, occurrence descriptions, history, and permitted transitions. New permissions are `facility_issue.read`, `facility_issue.update_status`, `facility_issue.assign`, and `facility_issue.close`. `SUPER_ADMIN` receives all four; `GENERAL_MANAGER` receives read only. Department Manager access is not enabled because R3 makes no broad role grant. Rich staff/team assignment and configurable routing are deferred because no approved workforce/routing model exists. No external notification delivery is implemented; creation, occurrence, and status events are placed in the existing integration outbox.

Migration: `20260821160000_r3_facility_issue_workflow` (additive, restrictive foreign keys, immutable evidence triggers, no existing data rewrite).
