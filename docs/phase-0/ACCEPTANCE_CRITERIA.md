# Acceptance Criteria

## Status and use

These are draft, testable restatements of requirements in the primary architecture source. They do not add thresholds or hospital policy. A criterion with an unresolved parameter includes **[DECISION REQUIRED]**.

## Phase 0 baseline

- The Phase 0 documents named in source Section 17 exist and are reviewed before application code is written.
- [DECISION REQUIRED] The project owner approves the completed Phase 0 baseline and referenced SRS before Phase 1/2 gates are considered passed.

## Architecture and deployment

- The system design is a Modular Monolith with a Next.js web application, modular NestJS API, separate Worker, PostgreSQL/Prisma persistence, and pnpm monorepo.
- Development, Staging, and Production use separate databases.
- The production design maps the documented workloads to the stated Azure target services.
- No Microservices are introduced in Version 1.

## Survey and QR workflow

- A Super Admin can create a survey, add ordered/translatable questions, preview it, publish a version, and create a QR source.
- Publishing a changed survey creates a new version; prior published versions with responses are not modified.
- Every accepted response references the exact survey version displayed to the patient.
- An opaque QR public code reveals no department/floor information and resolves server-side to a survey and location.
- Deactivated or invalid QR behavior is enforced according to an approved rule. **[DECISION REQUIRED]**
- Separate physical QR sources produce distinguishable location-level results while reusing the same survey template.

## Patient submission

- The survey interface supports Turkish, Arabic, and English and is mobile-first.
- When the applicable low-rating rule triggers, the patient cannot submit without a comment satisfying the configured rules.
- The API independently rejects the same invalid submission when browser validation is bypassed.
- A valid submission is protected against duplicate processing through idempotency controls.
- Survey-abuse controls use multiple signals and do not rely only on IP address.
- Patient-facing errors do not expose stack traces or sensitive internals.

## Negative-case workflow

- A qualifying low response is saved and creates one follow-up case with automatically calculated priority.
- Ratings of 3, 2, and 1 map to Medium, High, and Critical priority respectively under the stated source rule.
- [DECISION REQUIRED] The project owner approves how the fixed 3-or-below case trigger relates to configurable low-rating thresholds.
- The case records the source-defined fields and timestamps.
- Each case change adds a history/activity record rather than overwriting prior activity history.
- The qualifying case appears in the appropriate scoped dashboard and daily report.

## Authorization

- The API rejects a request for data outside the user's role and data scope even if the client constructs the request manually.
- A Department Manager cannot read another department unless explicitly assigned.
- Doctor-evaluation details are unavailable to Quality / Patient Experience and Department Manager roles under the stated policy.
- General Manager access is read only for system structure.
- Unauthorized access attempts create security-relevant log events without sensitive data.
- Sensitive operations require re-authentication or step-up MFA as listed in the source.
- [DECISION REQUIRED] All “Not stated” permissions in the RBAC draft are resolved before authorization implementation is accepted.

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
- [DECISION REQUIRED] Metric definitions, schedules, recipients, dissatisfaction-reason method, and report-accuracy tolerances are approved before reporting acceptance.

## Security, observability, and operations

- Production traffic is HTTPS-only with HSTS, Front Door/WAF, approved CORS, CSP, CSRF protection, secure cookies, input validation, request limits, and safe errors.
- PostgreSQL is not exposed to the public internet and uses private network connectivity.
- Audit and technical logs are separated logically and capture the source-listed event categories.
- Application telemetry is available through Application Insights/Log Analytics using OpenTelemetry.
- Backup restoration, permission tests, dependency scanning, penetration-testing checklist, and audit review are completed in the hardening phase.
- [DECISION REQUIRED] RPO, RTO, region, availability, alert ownership, incident response, and retention criteria are approved before production acceptance.

## Pilot acceptance

- The pilot is limited to doctors' and nursing surveys, two or three approved locations, one Admin, one trial General Manager, and one Department Manager.
- The pilot observes completion time, mobile errors, duplicate responses, comment clarity, permission correctness, and report accuracy.
- [DECISION REQUIRED] Approve numeric success criteria, pilot duration, issue severity thresholds, and go/no-go authority.
