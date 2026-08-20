# R1B — Room / Physical Context Administration

**Implementation status:** R1B ROOM ADMINISTRATION IMPLEMENTED.

## Delivered scope

The existing protected route `/[locale]/staff/qr-sources/organization` now presents the governed physical graph as a collapsed-by-default Hospital → Building → Floor → Room → Service Point tree with a selected-context detail pane. Desktop uses a split view. Mobile uses hierarchy-to-detail drill-in without horizontal scrolling.

Physical containment and organizational ownership are displayed in separate sections. Only Rooms expose the existing effective-dated primary-owner commands, and searchable owner results are restricted to active `DEPARTMENT`, `CLINIC`, and `UNIT` contexts. Legacy `LOCATION`, `UNIT`, `DEPARTMENT`, and `CLINIC` data remains readable without implying that organizational contexts or legacy Location are physical parents.

Creation actions follow the R1A parent/child matrix. Edit keeps type and machine code immutable while permitting localized names, display code, and valid physical-parent selection. Reparent preview shows the old and proposed physical paths; the server remains authoritative for type, active-parent, cycle, and optimistic-version validation. Deactivation is explicit, warns about blocking dependencies, never implies cascade deletion, and maps known conflicts to localized safe messages. Inactive physical contexts expose an explicit Reactivate command.

Room details show the current owner and a QR state summary (`No QR`, `ACTIVE`, `SUSPENDED`, `INACTIVE`, or `RETIRED`) with safe navigation to existing QR administration. R1B does not create, bind, generate, modify, or rotate QR sources.

## Read and authorization behavior

No new endpoint or permission was introduced. The existing `GET /api/v1/admin/organization-contexts` projection remains protected by `department.manage` and returns administration references rather than database IDs. Its existing single bounded context query now includes current QR bindings and source lifecycle state in the same database query. Room owner detail remains a targeted request for the selected Room only; there is no request per tree node.

The UI does not grant access: all reads and writes continue through the existing backend guard, global scope rule, permission, CSRF, validation, auditing, outbox, and optimistic concurrency boundaries. No role or RBAC semantics changed.

## Accessibility and localization

The tree uses semantic tree/group/treeitem roles, disclosure `aria-expanded`, roving focus, arrow-key navigation, visible focus states, textual active/inactive labels, semantic controls, labeled inputs, safe live loading/error states, and native confirmation for deactivation. All added interface copy is available in Turkish, Arabic, and English. Arabic inherits the established RTL staff shell, while machine/display codes remain intact.

## Verification

- Focused component/API suites: 42 tests passed.
- Repository unit/HTTP/component suite: 48 files, 369 tests passed.
- Fresh isolated PostgreSQL 18.3: all 16 existing migrations applied; 9 files, 61 integration tests passed.
- No Prisma schema change or migration was created.

The production build, coverage, lint, formatting, combined `pnpm check`, and browser review evidence are recorded at the implementation commit handoff.

## Explicit exclusions

Public Room landing, `FacilityIssue`, patient maintenance reporting, bulk Room creation, bulk QR generation, QR lifecycle changes, authorization broadening, Azure deployment, Pilot DB use, and TLS bypass remain outside R1B.
