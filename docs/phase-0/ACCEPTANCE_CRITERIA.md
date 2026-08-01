# Acceptance Criteria

## Status and use

These are draft, testable restatements of the primary source and project-owner decisions approved on 2026-08-01. They do not add hospital policy. Unresolved parameters reference canonical decision IDs.

## Phase 0 baseline

- The Phase 0 documents named in source Section 17 exist and are reviewed before application code is written.
- `[DECISION REQUIRED: DEC-001]` The project owner approves the completed Phase 0 baseline, SRS draft, and document precedence before Phase 1/2 gates are passed.

## Architecture and deployment

- The system design is a Modular Monolith with a Next.js web application, modular NestJS API, separate Worker, PostgreSQL/Prisma persistence, and pnpm monorepo.
- Development, Staging, and Production use separate databases.
- The production design maps the documented workloads to the stated Azure target services.
- No Microservices are introduced in Version 1.

## Survey and QR workflow

- A `SUPER_ADMIN` can create a survey, add ordered/translatable questions, preview it, publish a version, and create a QR source.
- Publishing a changed survey creates a new version; prior published versions with responses are not modified.
- Every accepted response references the exact survey version displayed to the patient.
- An opaque QR public code reveals no department/floor information and resolves server-side to a survey and location.
- Deactivated or invalid QR behavior is enforced according to `[DECISION REQUIRED: DEC-010]`.
- Separate physical QR sources produce distinguishable location-level results while reusing the same survey template.

## Patient submission

- The survey interface supports Turkish, Arabic, and English and is mobile-first.
- A patient can complete the normal no-sign-in QR workflow in approximately one minute under the approved test method. `[DECISION REQUIRED: DEC-032]`
- When any rating is <=3, the patient cannot submit without a reason satisfying the configured minimum.
- The API independently rejects the same invalid submission when browser validation is bypassed.
- A valid submission is protected against duplicate processing through idempotency controls.
- Survey-abuse controls use multiple signals and do not rely only on IP address.
- Patient-facing errors do not expose stack traces or sensitive internals.

## Negative-case workflow

- A qualifying low response is saved and creates one follow-up case with automatically calculated priority.
- Ratings of 3, 2, and 1 map to Medium, High, and Critical priority respectively under the stated source rule.
- The same fixed <=3 rule controls mandatory reason validation and automatic case creation.
- The case records the source-defined fields and timestamps.
- Each case change adds a history/activity record rather than overwriting prior activity history.
- The qualifying case appears in the appropriate scoped dashboard and daily report.

## Authorization

- The API rejects a request for data outside the user's role and data scope even if the client constructs the request manually.
- A Department Manager cannot read another department unless explicitly assigned.
- Doctor-evaluation details are unavailable to `QUALITY_PATIENT_EXPERIENCE` and `DEPARTMENT_MANAGER`.
- General Manager access is read only for system structure.
- Unauthorized access attempts create security-relevant log events without sensitive data.
- Sensitive operations require re-authentication or step-up MFA as listed in the source.
- `[DECISION REQUIRED: DEC-003, DEC-004, DEC-005]` The granular grants, scopes, multi-role behavior, and every default denial are approved before authorization implementation is accepted.

## Phone-number privacy

- No stored phone number is plaintext.
- Production encryption keys are absent from source code and production `.env` files and are accessed through Key Vault/Managed Identity.
- List views show a masked value.
- Only an explicitly permitted, step-up-authenticated user can decrypt a number.
- Every decryption creates an audit event.
- Emails never contain phone numbers or other patient details.

## Reports and notifications

- Daily reports contain all source-listed daily measures within the recipient's authorized scope.
- Monthly reports and senior-management views contain all source-listed measures that have approved calculation definitions.
- Daily and monthly jobs can run separately and failed delivery is retried and observable.
- Each authorized recipient receives the approved combination of in-app notification, summary email, and secure dashboard link.
- True patient response rate is not presented before a reliable eligible-visit denominator exists.
- `[DECISION REQUIRED: DEC-014, DEC-015, DEC-018, DEC-019, DEC-030]` Metric definitions, schedules, recipients, dissatisfaction-reason method, delivery recovery, snapshots, and report-accuracy tolerances are approved before reporting acceptance.

## Security, observability, and operations

- Production traffic is HTTPS-only with HSTS, Front Door/WAF, approved CORS, CSP, CSRF protection, secure cookies, input validation, request limits, and safe errors.
- PostgreSQL is not exposed to the public internet and uses private network connectivity.
- Audit and technical logs are separated logically and capture the source-listed event categories.
- Application telemetry is available through Application Insights/Log Analytics using OpenTelemetry.
- Backup restoration, permission tests, dependency scanning, penetration-testing checklist, and audit review are completed in the hardening phase.
- `[DECISION REQUIRED: DEC-021, DEC-026, DEC-027, DEC-028, DEC-029]` Retention, region/topology, resilience, alert ownership, and incident/production operations are approved before production acceptance.

## Pilot acceptance

- The pilot is limited to doctors' and nursing surveys, two or three approved locations, one `SUPER_ADMIN`, one trial `GENERAL_MANAGER`, and one `DEPARTMENT_MANAGER`.
- The pilot observes completion time, mobile errors, duplicate responses, comment clarity, permission correctness, and report accuracy.
- `[DECISION REQUIRED: DEC-032]` Approve numeric success criteria, pilot duration, issue severity thresholds, and go/no-go authority.
