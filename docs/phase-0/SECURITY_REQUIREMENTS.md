# Security Requirements

## Status and authority

This Phase 0 draft consolidates security requirements stated in the primary source. Missing implementation parameters and hospital policy remain **[DECISION REQUIRED]**.

## Identity and authentication

- Production staff authentication uses Microsoft Entra ID; the platform does not store staff passwords.
- Sign-in uses the organizational work account, Microsoft SSO, OAuth 2.0/OpenID Connect, and a secure application session.
- MFA can be enforced through Conditional Access and is required in the first-time sign-in flow described by the source.
- The internal user record is linked to the Entra Object ID.
- Re-authentication or step-up MFA is required for permission changes, Super Admin grants, large exports, phone decryption, retention changes, and major-department deletion/deactivation.

## Authorization

- Enforce RBAC and data-scope/row-level authorization on the backend.
- Every protected query applies the user's authorized data scope.
- UI hiding is not an authorization control.
- Reject and log unauthorized access attempts.
- Prevent Broken Access Control.

## Network and perimeter

- HTTPS only and HSTS.
- Azure Front Door Premium with WAF.
- Rate-limiting rules at the perimeter.
- Database not exposed to the internet.
- PostgreSQL accessible only through the private network.
- API not directly exposed outside required routes.
- CORS restricted to approved domains.

## Application security

- Strict Content Security Policy.
- CSRF protection.
- Secure, HttpOnly, SameSite cookies.
- Input sanitization and validation of all DTOs.
- XSS prevention.
- ORM/parameterized-query protections against SQL injection.
- Idempotency key/token for survey submission.
- Request and comment size limits.
- Stack traces hidden from end users.
- Secure error responses.

## Survey-abuse controls

- Rate limiting by IP and QR source.
- Anonymous session cookie.
- Idempotency token for each attempt.
- Minimum accepted completion time.
- Repeated identical-submission detection.
- Risk-triggered CAPTCHA rather than universal CAPTCHA.
- Abuse indicators logged without aggressive device fingerprinting.
- One-time visit token deferred as a future enhancement.

## Phone-number protection

- Never store phone numbers in plaintext.
- Encrypt at application level.
- Do not store the production encryption key in code or a production `.env` file.
- Protect keys with Azure Key Vault and access them using Managed Identity.
- Limit decryption to specific authorized permissions.
- Audit every decryption.
- Mask phone numbers in list views.

## Audit and technical logging

Audit logs include sign-in, question edits, survey publication, phone views/decryption, report export, case status changes, and permission grants. Technical logs include API errors, failed report deliveries, slow queries, failed login attempts, database connection errors, and response-time rates.

Application Insights and Log Analytics receive application performance, request, error, and telemetry data through OpenTelemetry.

## Security-hardening phase

Phase 10 includes WAF, rate limiting, CSP, CSRF, secure sessions, Key Vault, encryption, backup restore testing, dependency scanning, a penetration-testing checklist, permission tests, and audit review.

## Security decisions required

- [DECISION REQUIRED] Approve the threat model, privacy impact assessment, data classification, and trust boundaries.
- [DECISION REQUIRED] Approve Entra tenant/app registrations, claims, tenant restriction, provisioning/deprovisioning, Conditional Access, session lifetime, revocation, and emergency access.
- [DECISION REQUIRED] Define the session store/cookie boundaries and CSRF design for the Next.js/NestJS deployment topology.
- [DECISION REQUIRED] Define authorization permission identifiers, scope inheritance, deny precedence, multi-role behavior, and access-review policy.
- [DECISION REQUIRED] Select phone-encryption algorithm/design, key versions, rotation, re-encryption, recovery, and break-glass controls.
- [DECISION REQUIRED] Define public-code entropy/rotation, rate limits, idempotency lifetime, abuse signals, CAPTCHA provider/privacy, and false-positive handling.
- [DECISION REQUIRED] Define audit schema, tamper protection, access, alerting, retention, correlation, clock source, and export process.
- [DECISION REQUIRED] Define security alert ownership, incident response, evidence retention, and breach notification workflow.
- [DECISION REQUIRED] Define approved origins/domains, CSP directives, request limits, export limits, and redaction standards.
- [DECISION REQUIRED] Approve vulnerability, dependency, container, secret, and penetration-testing processes and remediation timeframes.
