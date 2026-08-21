# R2 — Public Room QR Landing Foundation

**Implementation status:** R2 ROOM QR LANDING FOUNDATION IMPLEMENTED. R3 subsequently activates the Facility Issue capability; see `R3_FACILITY_ISSUE_WORKFLOW.md`.

## Public contract and route

`GET /api/v1/public/service-points/:publicSourceReference?locale=tr|ar|en` anonymously resolves the existing opaque `QrSource.publicReference`. The patient route is `/p/:publicSourceReference?locale=tr|ar|en`. The survey action links to the unchanged `/survey/:publicSourceReference` flow using the same source identity and locale.

The contract returns `kind: ROOM`, direction and locale, localized Hospital/Building/Floor/Room display values, and `survey`/`facilityIssue` capability states. It withholds database IDs, administration references, machine codes, ownership, context revision and binding identifiers, authorization data, and staff data.

## Eligibility and lifecycle

Resolution requires one non-removed `ACTIVE` source, one current binding with a governed `ROOM` context, one current context revision at every level, and an active exact Room → Floor → Building → Hospital physical chain. Invalid references, suspended/retired sources, inactive ancestry, missing/current-binding ambiguity, non-Room sources, and invalid ancestry receive the same generic unavailable behavior without internal reason disclosure.

Survey capability is `AVAILABLE` only when the current binding targets a published version of an active template. An archived or withdrawn survey leaves the valid Room landing available but marks survey capability `UNAVAILABLE`. Existing non-Room `/survey` QR behavior, public-client duplicate guard, submission, CSRF exception, context/ownership snapshots, receipts, and lifecycle semantics are unchanged.

## R2 boundary and patient safety

At the R2 checkpoint, `FACILITY_ISSUE` was represented only as `COMING_SOON`. R3 changes that derived capability to `AVAILABLE` and adds the separately documented issue workflow. The landing continues to state in Turkish, Arabic, and English that it is not for medical emergencies or urgent clinical assistance and directs urgent needs to the nurse call button or hospital staff.

The query uses one bounded recursive traversal (maximum four physical nodes), not one query per ancestor. No Prisma schema change or migration is required.
