# Authorization Model - Version 1

## Document control

- Status: Approved logical-design baseline
- Approval date: 2026-08-01
- Governing decisions: DEC-003, DEC-004, DEC-005, DEC-016
- Production controls still open: DEC-017, DEC-020, DEC-021, DEC-023, DEC-025 through DEC-029

This contract governs backend authorization. UI visibility is never an authorization decision.

## Policy equation

Access is granted only when all applicable conditions are true:

`required permission AND active authorized assignment AND authorized scope AND doctor-data eligibility (when doctor evaluations are involved) AND no explicit deny`

Every capability not explicitly granted is denied. Authorization is recalculated server-side; stale frontend state, cached navigation, and hidden controls do not grant access.

## Canonical roles

- `SUPER_ADMIN`
- `GENERAL_MANAGER`
- `CHIEF_MEDICAL_OFFICER`
- `DEPARTMENT_MANAGER`
- `QUALITY_PATIENT_EXPERIENCE`

`Senior Management` is a dashboard grouping, not a role. Patient respondents are public actors, not RBAC users.

## Scope model

- Department assignments may inherit access to units and QR sources explicitly belonging to that department.
- Floors and physical locations are modeled explicitly.
- A floor or physical location never independently grants access to every department operating there.
- Assignments identify the permitted department, unit, floor, location, QR source, or object scope as applicable.
- Doctor-evaluation access always requires separate doctor-data eligibility.
- Every response permanently captures its resolved department, unit, floor, location, and QR-source context at submission time.
- Later organization changes do not rewrite historical response or case scope context.

## Assignment semantics

- A user may have multiple role-and-scope assignments.
- Active explicit grants combine only inside their authorized scopes.
- Explicit deny overrides a grant.
- Temporary assignments require `effective_from` and `expires_at` timestamps.
- Expired or revoked assignments provide no access.
- Revocation takes effect immediately at the logical authorization layer.
- Grant, deny, expiry, and revocation actions generate audit events.
- Local user deactivation takes effect immediately.

## Permission catalog and Version 1 defaults

The detailed catalog in `RBAC_MATRIX.md` is approved. The following boundaries are mandatory:

- `doctor_response.read` defaults only to `SUPER_ADMIN`, `GENERAL_MANAGER`, and `CHIEF_MEDICAL_OFFICER` within their applicable scopes.
- `QUALITY_PATIENT_EXPERIENCE` and `DEPARTMENT_MANAGER` do not receive doctor-evaluation details.
- `phone.decrypt` is not a broad or automatic role grant. It may be explicitly granted only to `SUPER_ADMIN`, a correctly scoped and explicitly authorized `DEPARTMENT_MANAGER`, or a correctly scoped and explicitly authorized `QUALITY_PATIENT_EXPERIENCE` user.
- `phone.decrypt` also requires authorized data scope, step-up authentication, and an audit event for every attempt and outcome.
- Survey creation, draft editing, publication, QR-source management, user management, role management, permission assignment, and system-settings management belong to `SUPER_ADMIN` only in Version 1.
- Response, report, and case exports apply authorization and scope before data selection and always generate an audit event.
- Permissions shown as having no default role in `RBAC_MATRIX.md` remain default-denied and require an explicit eligible-user grant; approval of this model does not create an unstated grant.

## Enforcement requirements

1. Evaluate policy before protected data is returned or changed.
2. Apply the same policy to lists, details, aggregates, exports, print views, jobs, and commands.
3. Reject and audit unauthorized attempts using safe metadata only.
4. Do not use a broad case or report permission to bypass doctor-data eligibility.
5. Re-evaluate assignments after grant, deny, expiry, revocation, or local deactivation.
6. Test negative authorization paths for every protected operation and scope boundary.

## Production gate

This document clears the Version 1 logical authorization model. Production Conditional Access, session duration, privileged activation, break-glass, access-review cadence, export thresholds, and operational ownership remain open under their production decisions.
