# Phase 3A Canonical RBAC Seed

## Seed contract

`prisma/seed.ts` invokes an idempotent PostgreSQL transaction. It upserts exactly five system roles and 32 system permissions, replaces only the canonical roles' mapping rows, and writes 52 role-permission mappings matching `docs/phase-0/RBAC_MATRIX.md`. Running it repeatedly produces the same result. It never creates an internal user or external identity.

## Roles

- `SUPER_ADMIN`
- `GENERAL_MANAGER`
- `CHIEF_MEDICAL_OFFICER`
- `DEPARTMENT_MANAGER`
- `QUALITY_PATIENT_EXPERIENCE`

## Permission catalog

The 32 codes are: `department.read`, `department.manage`, `response.read`, `response.export`, `doctor_response.read`, `case.read`, `case.assign`, `case.update_status`, `case.add_internal_note`, `case.record_contact`, `case.close`, `case.reopen`, `phone.masked_read`, `phone.decrypt`, `survey.read`, `survey.create`, `survey.edit_draft`, `survey.translation.manage`, `survey.publish`, `qr_source.read`, `qr_source.manage`, `user.read`, `user.manage`, `role.manage`, `permission.assign`, `audit.read`, `report.read`, `report.export`, `report.print`, `notification.read`, `system_settings.manage`, and `retention_settings.manage`.

## Restrictions preserved outside baseline mappings

`phone.decrypt` is an eligible, explicit per-assignment grant rather than a role default. Doctor-data eligibility is a separate record and is never seeded. No role mapping overrides explicit deny, scope, user status, effective dates, or authentication-strength policy.
