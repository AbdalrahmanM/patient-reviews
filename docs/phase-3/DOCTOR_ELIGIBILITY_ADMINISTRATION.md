# Doctor-Data Eligibility Administration

## Source requirement

Doctor-data eligibility is independent from roles, permissions, and organizational scope. `QUALITY_PATIENT_EXPERIENCE` and `DEPARTMENT_MANAGER` do not gain eligibility merely because they can access a case or department.

## Implemented behavior

- Global `permission.assign` permits bounded eligibility listing and versioned grant/revoke operations.
- A grant is accepted only when the target has an effective `SUPER_ADMIN`, `GENERAL_MANAGER`, or `CHIEF_MEDICAL_OFFICER` assignment at the requested start time.
- `QUALITY_PATIENT_EXPERIENCE`, `DEPARTMENT_MANAGER`, missing-user, duplicate-active, invalid-period, stale-version, and unauthorized requests fail closed.
- Eligibility has its own effective interval, lifecycle status, version, reason, and revocation evidence.
- Grant/revoke updates authorization freshness and transactional audit/outbox evidence.
- Effective-access inspection reports the independent eligibility result; it does not synthesize eligibility from a permission or scope.

No doctor response, patient, survey, case, or reporting data is introduced by this administration contract.
