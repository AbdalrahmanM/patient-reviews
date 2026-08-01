# Security Requirements - Version 1

## Status and authority

Approved logical security baseline. Production configuration and operations gates remain open and are listed below.

## Identity and authentication

- Production staff authentication uses Microsoft Entra ID; the platform stores no staff password.
- Accept only the hospital's explicitly configured tenant.
- The external identity key is tenant ID plus immutable Entra object ID; email and display name are not authorization keys.
- On first approved sign-in, JIT provisioning creates or links an internal user.
- Internal roles, permissions, and scopes are the authorization source of truth.
- Internal disablement is immediately effective; a user disabled through the approved identity lifecycle receives no access.
- Provisioning, linking, disabling, and reactivation are audited.
- Development and Staging use separate app registrations and approved test accounts.
- Source-listed sensitive actions require re-authentication or step-up.

## Authorization

Use `AUTHORIZATION_MODEL_V1.md` and `RBAC_MATRIX.md`. Default deny, backend enforcement, hybrid scopes, explicit-deny precedence, doctor-data eligibility, multiple effective-dated assignments, immediate logical revocation, and negative authorization tests are mandatory. UI state never grants access.

`phone.decrypt` is never a broad role grant. It may be explicitly granted only to eligible `SUPER_ADMIN`, correctly scoped `DEPARTMENT_MANAGER`, or correctly scoped `QUALITY_PATIENT_EXPERIENCE` users, and every attempt/outcome requires scope validation, step-up, and audit.

## Network and application baseline

- HTTPS, HSTS, Azure Front Door/WAF, private PostgreSQL, and restricted CORS.
- CSP, CSRF protection, Secure/HttpOnly/SameSite cookies, server validation, request/comment limits, safe errors, and XSS/SQL-injection/broken-access-control defenses.
- Validate DTOs, query parameters, headers, files, QR codes, cookies, and integration messages on the server.
- Do not expose sensitive data, internal identifiers, or department details in QR payloads, public URLs, diagnostics, or errors.

## Sensitive data

- Never store phone numbers in plaintext.
- Normalize valid phone numbers to E.164 before application-level authenticated encryption.
- Keep keys outside code and production environment files; production uses Key Vault and Managed Identity under the future approved cryptographic design.
- Mask phone values by default.
- Follow `PRIVACY_LOGICAL_BASELINE.md`; use synthetic data only until formal privacy/legal validation permits otherwise.

## Audit and logging

Use `AUDIT_EVENT_CONTRACT_V1.md`. Protected operations append the audit event and outbox transactionally. Application audit rows are append-only. `CaseActivity`, `AuditEvent`, and technical telemetry remain separate. Logs and audit metadata must not contain phone data, patient free text, tokens, cookies, raw session IDs, secrets, or unrestricted bodies.

## Public survey protection

Use multiple signals: IP and QR-source limits, anonymous cookie, idempotency, minimum completion time, identical-submission detection, suspicion-triggered CAPTCHA, and abuse logging without aggressive fingerprinting. A one-time visit token remains post-Version 1.

## Production gates

- `[DECISION REQUIRED: DEC-017]` Conditional Access, MFA/session, revocation, privileged activation, break-glass, and access review.
- `[DECISION REQUIRED: DEC-020]` large-export thresholds and artifact/download controls.
- `[DECISION REQUIRED: DEC-021]` retention, legal holds, disposition, and evidence.
- `[DECISION REQUIRED: DEC-023]` cryptography, key versioning/rotation, re-encryption, recovery, and break-glass.
- `[DECISION REQUIRED: DEC-025]` QR entropy/collisions and abuse/duplicate-control values/providers.
- `[DECISION REQUIRED: DEC-026]` region, isolation, tiers, scaling, and budget.
- `[DECISION REQUIRED: DEC-027]` concrete ingress, origins, network, DNS/certificates, request boundaries, and egress.
- `[DECISION REQUIRED: DEC-028]` availability, RPO/RTO, backup/restore, and DR.
- `[DECISION REQUIRED: DEC-029]` security/incident/change RACI, alert ownership, evidence handling, deployment/rollback, and supply-chain processes.
