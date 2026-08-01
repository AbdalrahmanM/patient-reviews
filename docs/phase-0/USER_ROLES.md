# User Roles

## Status and authority

This approved Phase 0 baseline normalizes role names and references the approved permission, scope, assignment, and identity rules in `RBAC_MATRIX.md` and `AUTHORIZATION_MODEL_V1.md`.

## Canonical taxonomy

| Canonical actor/role | Kind | Shared-dashboard grouping | Default data scope | Authority state |
| --- | --- | --- | --- | --- |
| Patient respondent | Public actor, not RBAC role | Patient survey | Current resolved QR source only | Approved |
| `SUPER_ADMIN` | Staff RBAC role | Admin | Global | Approved |
| `GENERAL_MANAGER` | Staff RBAC role | Senior Management | Global read/report scope | Approved |
| `CHIEF_MEDICAL_OFFICER` | Staff RBAC role | Senior Management | Authorized medical scope plus doctor-data eligibility | Approved |
| `DEPARTMENT_MANAGER` | Staff RBAC role | Department Management | Explicitly assigned departments | Approved |
| `QUALITY_PATIENT_EXPERIENCE` | Staff RBAC role | Quality / Patient Experience | Authorized non-doctor case/report scope | Approved |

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

Phone decryption and default-denied case commands remain separate granular permissions; global system management does not silently grant a sensitive action.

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

Doctor-case updates require the specific permission, active assignment, authorized medical scope, and doctor-data eligibility.

### `DEPARTMENT_MANAGER`

The `DEPARTMENT_MANAGER` can:

- read responses and follow-up cases only for explicitly assigned departments;
- view the authorized units and locations within that scope;
- print and export authorized information;
- add internal case notes; and
- not access other departments or doctor-evaluation details.

Case assignment and default-denied status commands require an explicit eligible-user grant and authorized scope.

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

## Assignment and identity model

- Users may hold multiple effective-dated role-and-scope assignments.
- Scoped grants combine; explicit deny overrides; doctor-data eligibility is an independent mandatory condition.
- Expiry, revocation, and local deactivation remove logical access immediately and are audited.
- JIT internal-user provisioning uses the configured Entra tenant ID plus immutable object ID; internal assignments are the authorization source of truth.
- `[DECISION REQUIRED: DEC-017]` Approve production access-review, revocation, privileged activation, and emergency access policy.

No unstated capability is an implicit grant. Backend policy defaults to deny until a stable permission, active assignment, authorized scope, and any required doctor-data eligibility are present.
