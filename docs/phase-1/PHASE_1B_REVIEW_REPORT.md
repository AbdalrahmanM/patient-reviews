# Phase 1B Review Report

## Executive summary

Phase 1B provides a coherent logical security and reliability design for the approved Modular Monolith. It connects public/staff/Worker workflows to a formal STRIDE/privacy/abuse/authorization threat model, explicit identity policy order, layered abuse controls, phone cryptographic boundaries, transactional audit/outbox behavior, recoverable report jobs, forty failure scenarios, and a mapped security test strategy.

The design does not set production-only session, cryptography, abuse, network, retry, retention, artifact, provider, or operational values. Only synthetic data remains permitted. Phase 1B is ready for Phase 1C design review after documentation validation; **Phase 2 must not start yet** because Phase 1C and final Phase 1 approval remain outstanding.

## Artifacts completed

- `WORKFLOW_SEQUENCE_DESIGN_V1.md`: 105 workflow IDs and seven category sequence diagrams.
- `THREAT_MODEL_V1.md`: assets, fifteen trust boundaries, STRIDE register/matrices, abuse/privacy analysis, critical/high and residual risks.
- `IDENTITY_AND_SESSION_SECURITY_V1.md`: Entra/JIT/session lifecycle and exact thirteen-step authorization order.
- `PUBLIC_SURVEY_ABUSE_PREVENTION_V1.md`: NORMAL/ELEVATED/SUSPICIOUS/BLOCKED classifications and minimized layered signals.
- `DATA_PROTECTION_AND_CRYPTOGRAPHY_V1.md`: authenticated phone-encryption envelope, Key Vault/Managed Identity flow, rotation/re-encryption properties.
- `AUDIT_AND_MONITORING_DESIGN_V1.md`: record separation, Version 1 action catalog, telemetry and alert categories.
- `BACKGROUND_JOBS_AND_DELIVERY_V1.md`: period/run/lease/snapshot/artifact/delivery/restart model.
- `FAILURE_AND_RECOVERY_SCENARIOS_V1.md`: FS-001 through FS-040 consistency and recovery contracts.
- `SECURITY_TEST_STRATEGY_V1.md`: requirement/threat/workflow/module/phase evidence catalog.

## Workflow coverage

The workflow catalog covers twenty public patient, seventeen survey/QR administration, fifteen identity/authorization, seventeen case, eleven sensitive-data, fifteen report/Worker, and ten audit/outbox workflows. Each inherits explicit cross-workflow rules and defines boundaries, validation, policy, scope, transaction, idempotency, evidence/events, failure/rollback/retry, safe user behavior, classification, requirements, threats, and tests.

## Threat and risk coverage

Threats cover identity/tenant/session/token spoofing; tampering/injection/XSS/SSRF/export generation; repudiation; cross-scope, doctor, phone, report, backup, telemetry, and environment disclosure; resource exhaustion/dependency outage; elevation/deny/cache/expiry failures; consent/retention/insider privacy; QR/submission/CAPTCHA abuse; and dependency/pipeline/privileged-insider supply-chain risks.

Critical risks concentrate on identity/session compromise, tampered submissions, stored XSS, audit/outbox integrity, injection/export formula attacks, cross-scope/doctor/phone/report leakage, stale privilege, consent/retention misuse, privileged insiders, and dependency compromise. High risks include QR/captcha abuse, temporary assignment persistence, provider outages, unsafe PDF/Blob handling, backups, time/report/job ambiguity, and pipeline compromise. None is treated as eliminated by a single control.

## Identity and session result

The design makes configured-tenant issuer validation and immutable Entra subject linkage prerequisites; local active user and internal assignments are authoritative. Explicit deny precedes grants, requested scope is intersected before data access, doctor eligibility is independent, and step-up precedes sensitive effects. Sessions rotate on creation, are revocable, avoid client-readable storage, require CSRF protection, and are invalidated by disablement/privilege/security events. DEC-017 values remain open.

## Abuse-prevention result

Abuse protection combines IP/prefix, QR source, anonymous session/cookie, nonce, idempotency, timing, duplicate pattern, request-quality, and challenge signals. It never blocks solely on a shared IP, never uses aggressive fingerprinting, and challenges only suspicious traffic with an accessible recovery requirement. DEC-025 supplies thresholds, provider, windows, retention, and degraded behavior.

## Data-protection result

Phone values are normalized to E.164 and protected with versioned authenticated-encryption envelopes bound to stable context. Key Vault and Managed Identity are explicit boundaries; deny decisions occur before key access. Plaintext is transient/non-cacheable and never logged. Rotation/re-encryption properties are defined without choosing the DEC-023 cipher/key/interval. Reports, exports, backups, environments, and data copies inherit classification and open lifecycle controls.

## Audit and monitoring result

AuditEvent, CaseActivity, telemetry, security alerts, IntegrationOutboxEvent, and AuditOutboxEvent are separate. Required audit writes are transactional, schema-allowlisted, append-only from the application, and exclude patient comments and phone values. The catalog covers identity, authorization, surveys, QR, exports/reports, decryption/contact, cases, audit access, and settings. Application Insights remains sanitized technical telemetry, not the audit sink.

## Background-job and delivery result

Daily/monthly periods use Europe/Istanbul calendar boundaries converted to UTC. Unique run identities, leases, immutable snapshots, staged/hashed artifacts, per-recipient attempts, partial success, terminal failure, manual recovery, cancellation, and Worker crash windows are documented. DEC-018/019/020/021/030 parameters remain open.

## Failure and recovery result

FS-001..040 cover database/dependency outages, version/session races, idempotency, encryption/KV, atomic response/case/audit/outbox failures, report/email/Blob failures, identity/authorization changes, telemetry outage, Worker/outbox crash windows, CAPTCHA/abuse behavior, malicious text, case concurrency, QR rotation, and mid-job authorization changes. Required consistency checks favor rollback/no access over misleading success.

## Security-test coverage

The strategy includes domain/validation/policy/scope/doctor/expiry/disabled/tenant/session/step-up/CSRF/XSS/injection/SSRF/BOLA/QR/abuse/idempotency/concurrency/case/crypto/decryption/redaction/audit/outbox/report/export/formula/PDF/Worker/SCA/secret/SAST/DAST/container/penetration/backup evidence. Tests are planned, not implemented.

## Questions and production gates

Non-blocking refinements remain for complaint-classification permission, historical display snapshot fields, and manual report-rerun permission. Production gates remain DEC-017 through DEC-021, DEC-023, and DEC-025 through DEC-032. The future connector boundary remains deferred post-Version 1. No new blocker before Phase 2 is introduced by Phase 1B.

## Inconsistencies discovered

No contradiction among approved Phase 0/SRS and Phase 1A logical design was found. The task brief transposed the Phase 0 hash as `c097c42`; the repository, prior approved status, `main`, and `origin/main` locally identify the approved commit as `ce97c42`. This is a task-metadata discrepancy, not an architecture decision, and repository history was not changed.

## Readiness

Subject to the validation results recorded in the task handoff, the logical Phase 1B security/workflow deliverables are ready to guide Phase 1C wireframes and interface validation design. Phase 1 remains incomplete. Phase 2 scaffolding, code, dependencies, schema, migrations, deployment, and CI/CD are not authorized.
