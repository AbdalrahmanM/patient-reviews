# User Roles

## Status and authority

This Phase 0 draft normalizes the role names approved by the project owner on 2026-08-01. Role capabilities below preserve the primary source and approved owner decisions. The granular permission defaults in `docs/phase-0/RBAC_MATRIX.md` remain a proposal until `DEC-003`, `DEC-004`, and `DEC-005` are approved.

## Canonical taxonomy

| Canonical actor/role | Kind | Shared-dashboard grouping | Default data scope | Authority state |
| --- | --- | --- | --- | --- |
| Patient respondent | Public actor, not RBAC role | Patient survey | Current resolved QR source only | Approved |
| `SUPER_ADMIN` | Staff RBAC role | Admin | Global | Approved |
| `GENERAL_MANAGER` | Staff RBAC role | Senior Management | Global read/report scope | Approved |
| `CHIEF_MEDICAL_OFFICER` | Staff RBAC role | Senior Management | Authorized medical/doctor scope | Approved; exact assignments pending DEC-004 |
| `DEPARTMENT_MANAGER` | Staff RBAC role | Department Management | Explicitly assigned departments | Approved |
| `QUALITY_PATIENT_EXPERIENCE` | Staff RBAC role | Quality / Patient Experience | Authorized non-doctor case/report scope | Approved; exact assignments pending DEC-004 |

`Admin` and `system administrator` are source-language aliases for `SUPER_ADMIN`; they are not additional roles. `Senior Management` is a navigation and capability grouping, not a canonical role. All staff roles use one shared dashboard application with permission-dependent navigation and data.

## Public actor

### Patient respondent

The patient respondent:

- does not create an account or sign in;
- scans an opaque QR code;
- selects Turkish, Arabic, or English;
- answers the active survey;
- provides a mandatory reason when any rating is 3 or below;
- may optionally request contact; and
- submits through client- and backend-validated flows.

The normal workflow is designed for completion in approximately one minute.

## Staff roles

### `SUPER_ADMIN`

The `SUPER_ADMIN` has global system-management access and can:

- manage departments, units, floors, and locations;
- create surveys and edit draft questions and translations;
- publish immutable survey versions;
- manage QR sources;
- manage users, roles, and permissions;
- access audit logs;
- read and export all authorized reports and evaluations; and
- manage system settings.

Phone decryption and case commands remain separate granular permissions; global system management does not silently grant an unresolved sensitive action.

### `GENERAL_MANAGER`

The `GENERAL_MANAGER` can:

- read all authorized departments and responses;
- read doctor-evaluation details;
- select and compare departments;
- read overall KPIs, daily/monthly reports, and open/closed cases;
- export and print authorized reports; and
- not change system structure.

### `CHIEF_MEDICAL_OFFICER`

The `CHIEF_MEDICAL_OFFICER` can:

- read doctor-evaluation details in authorized medical scope;
- compare authorized medical-service evaluations;
- review doctor-related follow-up cases; and
- not access system settings or data outside authorized scope.

The exact doctor-case update commands remain `[DECISION REQUIRED: DEC-003]`.

### `DEPARTMENT_MANAGER`

The `DEPARTMENT_MANAGER` can:

- read responses and follow-up cases only for explicitly assigned departments;
- view the authorized units and locations within that scope;
- print and export authorized information;
- add internal case notes; and
- not access other departments or doctor-evaluation details.

Case assignment and status-transition defaults remain `[DECISION REQUIRED: DEC-003]`.

### `QUALITY_PATIENT_EXPERIENCE`

The `QUALITY_PATIENT_EXPERIENCE` role can:

- follow authorized non-doctor follow-up cases;
- receive the authorized daily report;
- track resolution time;
- add internal notes; and
- change follow-up status within authorized scope.

This role SHALL NOT receive doctor-evaluation-detail access. Access to a case summary must not become a path to doctor response details.

## Doctor-evaluation boundary

Version 1 doctor surveys measure doctor-service experience at an authorized department, unit, or location. They do not identify or evaluate a named physician. Doctor-evaluation details are restricted to `SUPER_ADMIN`, `GENERAL_MANAGER`, and `CHIEF_MEDICAL_OFFICER`.

## Assignment and scope model requiring approval

- `[DECISION REQUIRED: DEC-003]` Approve the granular permission catalog and exact default grants, especially case assignment, status, close/reopen, contact, export, and phone decryption.
- `[DECISION REQUIRED: DEC-004]` Approve department/unit/floor/location inheritance and the additional doctor-data eligibility condition.
- `[DECISION REQUIRED: DEC-005]` Approve multi-role combination, explicit-deny precedence, temporary access, and effective-dated assignment behavior.
- `[DECISION REQUIRED: DEC-016]` Approve Entra provisioning/deprovisioning and mapping from external identity to internal role/scope assignments.
- `[DECISION REQUIRED: DEC-017]` Approve production access-review, revocation, privileged activation, and emergency access policy.

No “not stated” capability is an implicit grant. Backend policy defaults to deny until a stable permission and authorized scope are both present.
