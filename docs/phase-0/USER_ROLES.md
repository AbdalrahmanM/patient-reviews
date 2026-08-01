# User Roles

## Status and authority

This Phase 0 draft preserves role statements from the primary architecture source. It does not infer permissions that the source does not grant. **[DECISION REQUIRED]** marks unresolved role policy.

## Patient respondent

The patient respondent is a public actor rather than a staff RBAC role. The patient scans an opaque QR code, selects a language, completes the active survey, may request contact, submits with client- and server-side validation, and receives a thank-you page.

The source does not require a patient account.

## Super Admin

The source also describes this role as the system administrator. It can:

- Access all departments and all evaluations.
- Create and manage departments, units, and floors.
- Create surveys.
- Edit questions and translations.
- Publish new survey versions.
- Create and deactivate QR codes.
- Manage users and permissions.
- Access Audit Logs.
- Manage system settings.
- Export all reports.

## General Manager

- Views all departments.
- Views doctors' evaluations.
- Compares departments.
- Views overall KPIs.
- Views open and closed complaints.
- Views daily and monthly reports.
- Exports and prints reports.
- Has read-only access and cannot modify the system structure.

## Chief Medical Officer

- Views doctors' evaluations.
- Compares medical service evaluations.
- Follows up negative doctor-related cases.
- Cannot view system settings or evaluations outside the authorized scope.

## Department Manager

- Views only the assigned department or explicitly assigned departments.
- Views locations and units within that scope.
- Reads evaluations in scope.
- Prints and exports evaluations in scope.
- Follows up negative cases in scope.
- Adds internal notes.
- Assigns a case to a staff member only when granted that permission.
- Cannot view other departments.

## Quality / Patient Experience

- Follows up negative cases within the authorized scope.
- Receives the daily report.
- Tracks resolution time.
- Adds notes and changes follow-up status.
- Does not receive access to doctor-evaluation details unless the stated policy is changed later.

## Role grouping and dashboard model

The source defines three staff dashboard types—Admin, Department Manager, and Senior Management—inside one Next.js application. The role-to-dashboard mapping is only partly stated:

| Role | Evident dashboard grouping | Source limitation |
| --- | --- | --- |
| Super Admin | Admin | Explicitly described. |
| General Manager | Senior Management | Inferred from capabilities and Phase 8; not explicitly named as a mapping. |
| Chief Medical Officer | Senior Management | Inferred from capabilities and Phase 8; not explicitly named as a mapping. |
| Department Manager | Department Manager | Explicitly described. |
| Quality / Patient Experience | [DECISION REQUIRED] | No dashboard type is assigned in the source. |

## Role-policy decisions

- [DECISION REQUIRED] Approve the canonical role names and whether “Admin” and “Super Admin” are one role.
- [DECISION REQUIRED] Confirm whether “Senior Management” is a dashboard grouping, a role, or both.
- [DECISION REQUIRED] Assign the Quality / Patient Experience role to an interface and navigation model.
- [DECISION REQUIRED] Define whether one user may hold multiple roles and how conflicting grants/denials are resolved.
- [DECISION REQUIRED] Define department, unit, floor, location, case, survey-category, and doctor-related data scopes for each role.
- [DECISION REQUIRED] Define who provisions, deactivates, and periodically reviews users and role assignments.
- [DECISION REQUIRED] Define who may be assigned to a follow-up case and whether assigned staff need a separate role.
- [DECISION REQUIRED] Define whether Super Admin can perform case follow-up actions; the source grants global access but does not enumerate those actions.
- [DECISION REQUIRED] Define whether the Chief Medical Officer can add notes, assign, change status, close, or reopen doctor-related cases.
- [DECISION REQUIRED] Define the exact meaning of “doctor evaluations” while named-physician evaluation remains outside Version 1.
