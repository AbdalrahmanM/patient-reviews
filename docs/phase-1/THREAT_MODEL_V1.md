# Threat Model - Version 1

## Method, scoring, and authority

This logical threat model combines STRIDE, privacy analysis, abuse cases, and authorization/data-scope analysis. It refines approved requirements; it does not claim that Entra, MFA, WAF, encryption, or any single control eliminates a class of threats. Likelihood and impact are qualitative (`L`, `M`, `H`); initial risk is `CRITICAL`, `HIGH`, `MEDIUM`, or `LOW`. Residual risk assumes the listed logical controls and remains subject to implementation evidence and production gates.

Each threat row specifies asset/actor/prerequisite/path, risk, preventive (**P**), detective (**D**), recovery (**R**) controls, residual risk, owner/workflows, verification/test, and gate/non-production limitation.

## Assets

| Class | Assets |
| --- | --- |
| Identity/authorization | Staff identities, Entra subject linkage, sessions, role/permission/scope assignments, explicit denies, doctor-data eligibility |
| Survey/QR | Templates, drafts, published versions, translations, QR public codes and effective assignment history |
| Patient/contact | Anonymous sessions, responses, ratings, structured reasons, free text, contact consent, encrypted and masked phone values |
| Case/reporting | Follow-up cases, triggers, internal notes, complaint classifications, CaseActivity, exports, generated reports and snapshots |
| Security/integration | AuditEvent, AuditOutboxEvent, IntegrationOutboxEvent, cryptographic keys, configuration, telemetry, alerts, backups |

## Trust-boundary annotations

| Boundary | Untrusted input / principal risk | Required controls |
| --- | --- | --- |
| TB-01 Patient device -> public edge | Codes, headers, cookies, bodies, automation | HTTPS, WAF defense-in-depth, bounded requests, rate/abuse classification, generic errors |
| TB-02 Edge -> web application | Forwarded identity/network metadata | Trust only configured proxy chain; overwrite untrusted forwarded headers; origin restrictions |
| TB-03 Web -> public API | Anonymous session, nonce, idempotency, answers | Server validation, secure cookies/tokens, CSRF model where cookie-authenticated, idempotency |
| TB-04 Staff device -> Entra | Credentials/token issuance/lost device | Organizational tenant/CA gate DEC-017, phishing-resistant controls as approved, device response |
| TB-05 Staff browser -> dashboard | Session theft/fixation, XSS/CSRF | HttpOnly/Secure/SameSite cookies, rotation, CSP, CSRF, output encoding |
| TB-06 Dashboard -> authenticated API | BOLA/IDOR, stale privilege, tampered input | Per-request identity and policy evaluation, scope-first queries, version preconditions |
| TB-07 API -> PostgreSQL | Injection, overprivileged DB identity, tampering | Parameterized ORM later, least privilege, private network, transaction constraints |
| TB-08 API -> Key Vault | Unauthorized decrypt/key outage | Managed Identity, minimum key permission, associated data, safe errors, audit |
| TB-09 Worker -> database | Duplicate jobs, stale lease, broad reads | Workload identity, leases, idempotent stages, scoped report contracts |
| TB-10 Worker -> Blob | Report leakage/tamper | Classification, private storage, hash, authorized expiring access DEC-020/030 |
| TB-11 Worker -> email provider | Recipient/content leakage | Detail-free content, allowlisted recipient policy, delivery audit, provider review |
| TB-12 Application -> telemetry | Sensitive logging, metadata inference | Allowlist/redaction, no bodies/tokens/free text/phone, controlled access/retention |
| TB-13 Application -> future consumers | Replay/schema/purpose creep | V1 disabled; versioned outbox, idempotency, minimized contract, future approval |
| TB-14 Dev/Staging/Production | Cross-environment identity/data/key leakage | Separate DBs, app registrations, keys/storage, synthetic-only non-production |
| TB-15 Administrative boundary | Malicious/compromised privileged actor | Granular permission, step-up, dual review recommendation, immutable audit/alerts |

## Threat register

| ID / category | Asset, actor, prerequisite, attack path | L/I/risk | P / D / R controls | Residual; owner/workflows | Verification/test; gate/limitation |
| --- | --- | --- | --- | --- | --- |
| TH-SPF-001 Spoofing | Entra linkage; external attacker with forged/stolen token submits mutable identity claim | M/H/CRITICAL | P validate signature/issuer/audience/nonce and tenant+immutable object ID; D sign-in anomaly/AE; R revoke session/link review | M; Identity; WF-AUTH-001,003,004 | OIDC contract, token negative E2E; DEC-017; approved test accounts only |
| TH-SPF-002 Spoofing | Tenant restriction; attacker from other tenant attempts JIT | M/H/HIGH | P exact configured tenant before lookup/JIT; D denied-tenant AE/alert threshold; R revoke accidental link | L; Identity; WF-AUTH-002,006 | Tenant matrix tests; DEC-017 |
| TH-SPF-003 Spoofing | Session; thief reuses cookie/lost device | M/H/CRITICAL | P secure cookie, TLS, rotation, step-up; D concurrent/anomalous access signals; R revoke all sessions/lost-device process | M; Identity; WF-AUTH-004,013,014, WF-DATA-005 | Session theft/revocation tests; DEC-017/029 |
| TH-SPF-004 Spoofing | Anonymous session/token; attacker fixes/replays public token | M/M/HIGH | P high-entropy opaque token/digest, expiry, rotation, nonce; D reuse/velocity signal; R invalidate session | L-M; PublicSurvey; WF-PUBLIC-003,015 | Fixation/replay tests; DEC-025 |
| TH-SPF-005 Spoofing | Worker/integration identity; attacker invokes internal interface | L/H/HIGH | P private ingress/workload identity/least privilege; D failed workload auth alert; R revoke identity/lease | L; Integrations/Reports; WF-REPORT-001, WF-AUDIT-004 | Workload identity contract; DEC-027/029 |
| TH-TMP-001 Tampering | Submission; attacker changes answers/version/session fields | H/H/CRITICAL | P exact server-side version/schema validation, signed/opaque context; D validation/abuse metrics; R reject/expire session | M; Responses; WF-PUBLIC-006,007,010 | Tampered payload/property tests |
| TH-TMP-002 Tampering | Case state/priority/triggers; staff/API bypasses state rules | M/H/HIGH | P domain state machine, DB constraints, optimistic version; D AE/CA reconciliation; R rollback/corrective governed activity | L; Cases; WF-CASE-001..017 | State/concurrency/fault tests |
| TH-TMP-003 Tampering | QR assignment/label; insider relinks or relocates code | M/H/HIGH | P SA-only effective history/rotation rules; D lifecycle AE and suspicious source metrics; R deactivate/rotate/relink prospectively | M; QRSources; WF-ADMIN-013..017 | History/rotation/security tests; DEC-025 |
| TH-TMP-004 Tampering | Copied/compromised QR label by outsider | H/M/HIGH | P opaque code, contextual monitoring, rotation; D geography/velocity/duplicate signals; R generic block/rotate | M; Abuse/QRSources; WF-PUBLIC-001,017, WF-ADMIN-016 | Copied-label abuse simulation; DEC-025 |
| TH-TMP-005 Tampering | Published survey/version/translations | M/H/HIGH | P immutable published graph/hash/version precondition; D publication AE/hash checks; R withdraw and publish new version | L; Publication; WF-ADMIN-003..011 | Immutability/hash integration tests; DEC-031 |
| TH-TMP-006 Tampering | Malicious free text/stored or reflected XSS | H/H/CRITICAL | P bounded input, contextual output encoding, CSP, safe renderer; D CSP/security telemetry without text; R isolate/fix rendering, invalidate artifact | M; Responses/Web/Cases; WF-PUBLIC-009,011, WF-CASE-012 | Stored/reflected XSS and malicious Unicode tests |
| TH-TMP-007 Tampering | Audit/CaseActivity deletion or update by app/insider | M/H/CRITICAL | P append-only API/DB privileges, audit outbox; D gap/hash/tamper review future; R immutable sink/reconcile/incident | M; Audit/Cases; WF-AUDIT-001,009, WF-CASE-015 | Mutation-denial and reconciliation tests; DEC-021/024/029 |
| TH-TMP-008 Tampering | Ciphertext/context/key version alteration | L/H/HIGH | P authenticated encryption + associated context + version validation; D crypto-failure AE/alert; R deny decrypt/re-encrypt from trusted source if approved | L; ContactRequests; WF-PUBLIC-013, WF-DATA-006 | Tamper/wrong-context crypto tests; DEC-023 |
| TH-TMP-009 Tampering | Time-zone/cutoff manipulation changes metrics | M/M/MEDIUM | P governed Europe/Istanbul rules/fixed run cutoff; D snapshot definition/hash comparison; R regenerate new snapshot | L; Reports; WF-REPORT-001..003 | Boundary/date property tests |
| TH-TMP-010 Tampering | Spreadsheet formula injection in export | H/H/CRITICAL | P neutralize formula-leading cells, fixed columns, no raw formula; D export scanner/test; R revoke artifact/regenerate | L; Reports; WF-REPORT-006 | CSV/XLSX formula corpus tests; DEC-020 |
| TH-TMP-011 Tampering | Unsafe PDF/renderer payload or command injection | M/H/HIGH | P no shell interpolation, safe library/API, bounded templates, output encoding; D generation failures/scanning; R isolate worker/revoke artifact | L-M; Reports; WF-REPORT-007 | Renderer injection/resource tests |
| TH-TMP-012 Tampering | Blob artifact replacement | L/H/HIGH | P private storage, content hash, immutable version/key, least privilege; D hash mismatch/access logs; R mark unavailable/regenerate | L; Reports; WF-REPORT-009 | Hash/tamper/access tests; DEC-030 |
| TH-TMP-013 Tampering | Outbox replay/payload/schema modification | M/H/CRITICAL | P immutable event meaning, schema validation, consumer eventId dedupe; D duplicate/version/attempt metrics; R terminal state/reconcile | L-M; Integrations; WF-AUDIT-002,004..007 | Replay/schema/fault contract tests; DEC-019 |
| TH-TMP-014 Tampering | SQL/command injection through external input | M/H/CRITICAL | P typed validation, parameterized ORM later, no shell construction; D WAF/DB error/security telemetry; R block/patch/review exposure | L; API/Reports; all external workflows | Injection suites/SAST/DAST |
| TH-TMP-015 Tampering | SSRF via future URL/provider/artifact input | L/H/HIGH | P no arbitrary URLs, allowlisted destinations, egress restrictions; D egress anomaly; R revoke connector/identity | L; Integrations/Reports; WF-REPORT-009,010 | SSRF tests where adapters accept URLs; DEC-027 |
| TH-REP-001 Repudiation | Staff denies admin/publication/QR/authorization action | M/H/HIGH | P authenticated actor/correlation/transactional AE; D audit review; R investigate/reconcile | L; Audit/all admin; WF-ADMIN-001..016, WF-AUTH-003 | Required-event completeness tests; DEC-024/029 |
| TH-REP-002 Repudiation | Staff denies case note/transition/classification | M/H/HIGH | P immutable CA + safe AE; D timeline/audit correlation; R governed corrective action | L; Cases/Audit; WF-CASE-005..015 | CA/AE correlation tests |
| TH-REP-003 Repudiation | Patient retry yields ambiguous response/case outcome | H/M/HIGH | P idempotency record and atomic commit; D conflict/duplicate metrics; R return prior opaque completion | L; Responses; WF-PUBLIC-006,007,015, WF-AUDIT-003 | Network-fault idempotency tests |
| TH-REP-004 Repudiation | Worker/provider delivery ambiguity/crash before acknowledgement | H/M/HIGH | P persisted attempts/eventId/idempotent provider key; D stuck lease/duplicate metrics; R reclaim/reconcile/manual rerun | M; Worker/Notifications; WF-REPORT-011..015, WF-AUDIT-004..006 | Crash-window/recovery tests; DEC-019 |
| TH-ID-001 Disclosure | Sensitive values enter logs/telemetry/audit | M/H/CRITICAL | P schema allowlist/redaction/prohibited-field guard; D automated log scans; R restrict/purge under policy/incident | M; Audit/Telemetry; WF-AUDIT-010 | Canary/redaction/payload tests; DEC-021/029 |
| TH-ID-002 Disclosure | Cross-department/unit/case data via BOLA/IDOR | M/H/CRITICAL | P policy before lookup/list/aggregate, scoped DB query; D denial AE/anomaly; R revoke sessions/incident | M; Authorization/business modules; WF-AUTH-011, WF-CASE-004,017 | IDOR/BOLA/cross-scope matrix |
| TH-ID-003 Disclosure | Unauthorized phone/ciphertext/masked value | M/H/CRITICAL | P separate permissions/scope/step-up, no ciphertext exports; D every attempt AE/alert; R revoke/review/rotate key if needed | M; ContactRequests; WF-DATA-001..008 | Phone authorization/crypto/log tests; DEC-017/023 |
| TH-ID-004 Disclosure | Report/aggregate leaks unauthorized departments/doctor data | M/H/CRITICAL | P scope and doctor eligibility before aggregation; D export/report AE; R revoke artifact/session | M; Reports; WF-REPORT-004,005,008 | Report scope/doctor negative tests |
| TH-ID-005 Disclosure | Export/generated report leaked or unsafe download | M/H/CRITICAL | P classification/private Blob/reauthorize/expiry; D download AE; R revoke object/access | M; Reports; WF-REPORT-006,007,009 | Artifact authorization tests; DEC-020/030 |
| TH-ID-006 Disclosure | QR/error/timing reveals department/version existence | H/M/HIGH | P generic localized response and timing normalization/bounds; D probe metrics; R temporary block | L-M; PublicSurvey; WF-PUBLIC-001,002,019,020 | Enumeration/error/timing tests; DEC-025 |
| TH-ID-007 Disclosure | Email notification includes patient or wrong-scope detail | M/H/CRITICAL | P detail-free template and recipient-scope policy; D content/recipient contract tests; R recall impossible, revoke link/incident | M; Notifications; WF-REPORT-010 | Email snapshot/recipient tests; DEC-018 |
| TH-ID-008 Disclosure | Backup compromise | L/H/HIGH | P platform encryption/access isolation/key separation; D backup access alerts/reviews; R revoke credentials/restore trusted copy/incident | M; Platform; all data workflows | Backup access/restore evidence; DEC-021/028/029 |
| TH-ID-009 Disclosure | Environment-crossing production data/session/key | M/H/CRITICAL | P separate DB/app/key/storage, synthetic-only; D environment-tag/data scans; R quarantine/purge/rotate | L; Platform/Identity; WF-AUTH-001, WF-DATA-006 | Environment isolation and seed scans; DEC-026/027 |
| TH-ID-010 Disclosure | Telemetry metadata inference or staff identifiers overexposed | M/M/MEDIUM | P minimization/pseudonymous safe IDs/access control; D telemetry schema audit; R reduce fields/retention | L; Telemetry; all | Schema/redaction tests; DEC-021/029 |
| TH-DOS-001 DoS | QR guessing/enumeration and invalid-code flood | H/M/HIGH | P layered IP+source/session limits, WAF defense, bounded work; D invalid-code velocity; R temporary block/scale per approved plan | M; Abuse/PublicSurvey; WF-PUBLIC-001,002,017 | Load/enumeration/shared-IP tests; DEC-025/026 |
| TH-DOS-002 DoS | Automated spam/repeated answer patterns | H/M/HIGH | P classifier, nonce, idempotency, duplicate detection, risk CAPTCHA; D abuse metrics; R block/recover | M; Abuse; WF-PUBLIC-015..018 | Bot/duplicate/false-positive tests; DEC-025 |
| TH-DOS-003 DoS | Oversized/malicious bodies or free text exhaust resources | H/M/HIGH | P edge/API size/count/time bounds; D rejection/latency metrics; R shed load | L-M; API; WF-PUBLIC-006,011 | Boundary/load/fuzz tests |
| TH-DOS-004 DoS | Excessive reports/exports/jobs/outbox retries | M/H/HIGH | P permissions, quotas/leases/idempotency/bounded batches; D queue/lease/attempt alerts; R cancel/terminal/manual recovery | M; Reports/Worker; WF-REPORT-001..015 | Concurrency/load/recovery tests; DEC-019/020/026 |
| TH-DOS-005 DoS | CAPTCHA/Entra/KV/email/Blob dependency outage | M/H/HIGH | P timeouts/circuit behavior/no misleading success; D dependency health; R safe retry/fallback per approved policy | M; affected adapters; WF-PUBLIC-018, WF-DATA-006, WF-REPORT-009,010 | Failure injection; DEC-019/023/028 |
| TH-EOP-001 Elevation | Role/permission/admin or complaint-classification escalation | M/H/CRITICAL | P granular permission, step-up, default deny, versioned command; D authorization-change AE/alert; R revoke assignments/sessions | M; Users/Auth/Cases; WF-ADMIN-001..016, WF-AUTH-013, WF-CASE-013 | Role/permission/step-up negative tests; DEC-017 |
| TH-EOP-002 Elevation | Multi-role assignment union broadens beyond intended scopes | M/H/HIGH | P combine grants only within typed scopes; D policy decision diagnostics; R correct/revoke | L; Authorization; WF-AUTH-007 | Property-based assignment matrix |
| TH-EOP-003 Elevation | Explicit-deny bypass | M/H/CRITICAL | P deny evaluation before final grant; D deny outcome AE; R invalidate cache/revoke | L; Authorization; WF-AUTH-008 | Deny-precedence exhaustive tests |
| TH-EOP-004 Elevation | Disabled/revoked user retains active/stale session | M/H/CRITICAL | P per-request status/authoritative change invalidation; D post-disable access attempts; R revoke sessions | M; Identity/Auth; WF-AUTH-005,010,015 | Active-session revoke tests; DEC-017 |
| TH-EOP-005 Elevation | Temporary assignment persists after expiry | M/H/HIGH | P UTC effective checks/no stale cache; D expired-use denial AE; R invalidate projection | L; Authorization; WF-AUTH-009,015 | Clock-boundary/cache tests |
| TH-EOP-006 Elevation | Cross-department/unit/location scope bypass | M/H/CRITICAL | P typed snapshot scope intersection before query; D denial AE; R revoke/review | M; Authorization; WF-AUTH-011, WF-CASE-017, WF-REPORT-008 | Negative scope matrix |
| TH-EOP-007 Elevation | Broken object-level authorization/IDOR on case/response | M/H/CRITICAL | P object lookup through authorized scope; D enumeration denials; R revoke/session review | M; API; WF-CASE-005..017 | IDOR/BOLA E2E |
| TH-EOP-008 Elevation | Doctor data exposed through broad case/report permission | M/H/CRITICAL | P independent eligibility plus permission/scope/redaction; D doctor-access AE/queries; R revoke/artifact invalidation | M; Authorization/Reports/Cases; WF-AUTH-012, WF-REPORT-005,008 | Doctor eligibility negative matrix |
| TH-EOP-009 Elevation | Unauthorized phone decryption or misuse | M/H/CRITICAL | P eligible roles only, explicit grant, scope, step-up, purpose/use state; D every attempt AE/alert; R revoke/session/key incident | M; Contact/Auth; WF-DATA-002..008 | End-to-end decryption policy tests; DEC-017/023 |
| TH-PRIV-001 Privacy | Contact collected/used without explicit consent or after withdrawal | M/H/CRITICAL | P unchecked control, purpose evidence, use-state check; D consent/contact AE; R cease contact/withdrawal incident | M; ContactRequests/Cases; WF-PUBLIC-012..014, WF-DATA-009,010 | Consent/withdrawal tests; DEC-021/legal approval |
| TH-PRIV-002 Privacy | Identifiable data retained/copied beyond approved purpose | M/H/CRITICAL | P retention/legal-hold states, export controls, synthetic-only; D inventory/purge evidence; R approved anonymize/delete | M; all data modules; WF-DATA-011 | Retention workflow tests; DEC-021 |
| TH-PRIV-003 Privacy | Metadata/timing enables patient/department inference | M/M/HIGH | P generic errors/minimized events/aggregation thresholds if approved; D probe/access analytics; R reduce metadata | M; PublicSurvey/Reports; WF-PUBLIC-002,019, WF-REPORT-004 | Privacy/timing tests; DEC-025 |
| TH-PRIV-004 Privacy | Malicious insider browses scoped sensitive data without need | M/H/CRITICAL | P least privilege/object scope/purpose/step-up; D detailed AE/behavior alerts; R revoke/investigate | M-H; Auth/Audit; sensitive staff workflows | Access analytics/manual review tests; DEC-017/024/029 |
| TH-ABUSE-001 Abuse | Shared hospital Wi-Fi causes false block or attacker hides in crowd | H/M/HIGH | P never IP-only; combine source/session/velocity/content; D false-positive metrics; R accessible retry/review window | M; Abuse; WF-PUBLIC-017,018 | Shared-IP load/fairness tests; DEC-025 |
| TH-ABUSE-002 Abuse | QR guessing/enumeration/copied/relocated/compromised label | H/M/HIGH | P entropy, opaque errors, source monitoring, effective history/rotation; D probe/location anomalies; R rotate/deactivate | M; QRSources/Abuse; WF-PUBLIC-001,002, WF-ADMIN-014..016 | Enumeration/copy/rotation tests; DEC-025 |
| TH-ABUSE-003 Abuse | Anonymous cookie/session signal becomes fingerprint | M/M/HIGH | P short-lived random first-party signal/minimal fields/no cross-site persistence; D privacy review; R expire/purge | L-M; Abuse; WF-PUBLIC-003,017 | Cookie privacy/expiry tests; DEC-025/021 |
| TH-ABUSE-004 Abuse | Idempotency/nonce manipulation or repeated duplicates | H/M/HIGH | P digest binding/unique key/nonce expiry; D conflict/duplicate metrics; R invalidate/block | L-M; Responses/Abuse; WF-PUBLIC-015..017 | Conflict/replay/concurrency tests; DEC-025 |
| TH-ABUSE-005 Abuse | CAPTCHA blocks disabled users or provider tracks them | M/H/HIGH | P suspicious-only, accessible alternative, minimized provider data; D failure/accessibility metrics; R bypass/recovery process under approved policy | M; Abuse; WF-PUBLIC-018 | Accessibility/provider outage/privacy tests; DEC-025/031 |
| TH-SUP-001 Supply chain | Compromised dependency/build package | M/H/CRITICAL | P lockfile/provenance/minimal deps/SBOM later; D SCA/SAST/container scan; R patch/rollback/rotate | M; Platform; all | Dependency/secret/container scanning; DEC-029 |
| TH-SUP-002 Supply chain | Malicious CI/deployment artifact or secret exposure | L/H/HIGH | P protected pipeline/least privilege/signed provenance later; D audit/secret scan; R revoke/rebuild | M; Platform; none in Phase 1 docs | CI threat review in Phase 2+, DEC-029 |
| TH-SUP-003 Insider | Privileged staff alters configuration/exports data | M/H/CRITICAL | P granular step-up/separation recommendation; D immutable audit/alerts/reviews; R revoke/incident/restore | M-H; Users/Settings/Reports; admin/report workflows | Privileged abuse scenarios; DEC-017/020/029 |

## STRIDE matrix

| STRIDE | Primary IDs | Highest affected boundaries | Principal controls |
| --- | --- | --- | --- |
| Spoofing | TH-SPF-001..005 | TB-01, TB-04..06, TB-09, TB-13 | Issuer/tenant/subject validation, secure sessions, workload identity, replay resistance |
| Tampering | TH-TMP-001..015 | TB-03, TB-06..10, TB-13 | Server validation, immutability, transactions, authenticated encryption, safe generation |
| Repudiation | TH-REP-001..004 | TB-06, TB-09..13 | Transactional AE/CA, correlation, idempotency, delivery attempts |
| Information disclosure | TH-ID-001..010 | All, especially TB-06, TB-08, TB-10..14 | Scope-first access, minimization, encryption, redaction, artifact controls |
| Denial of service | TH-DOS-001..005 | TB-01..03, TB-09..13 | Layered rate limits, bounded work, leases, retries/circuit behavior, alerts |
| Elevation of privilege | TH-EOP-001..009 | TB-05, TB-06, TB-15 | Default deny, assignment/scope/deny/eligibility order, step-up, audit |

## Abuse-case matrix

| Abuse case | Threat IDs | Safe system response |
| --- | --- | --- |
| Shared-IP flood or legitimate crowd | TH-DOS-001, TH-ABUSE-001 | Combine signals; never block solely on IP; accessible recovery |
| QR probing/copy/relocation | TH-TMP-003/004, TH-ABUSE-002 | Generic error, signal, prospective relink/deactivate/rotate |
| Bot/duplicate/idempotency abuse | TH-DOS-002, TH-ABUSE-004 | Deduplicate, elevate, suspicious-only CAPTCHA, bounded block |
| Privileged browsing/export/decrypt | TH-EOP-001/009, TH-PRIV-004, TH-SUP-003 | Least privilege, step-up, purpose, immutable audit, incident response |

## Privacy-risk matrix

| Privacy risk | Data | Controls / approval |
| --- | --- | --- |
| Secondary contact use | Consent/phone/case | Purpose evidence, withdrawal enforcement; DEC-021/legal approval |
| Excess retention/copy | Responses, notes, exports, backups | Retention/legal-hold states, synthetic-only; DEC-020/021/028/030 |
| Observability leakage | Free text, phone, tokens, metadata | Prohibited-field schemas and automated scans; DEC-021/029 |
| Provider exposure | CAPTCHA/email/telemetry | Minimized contracts and provider review; DEC-018/025/029 |

## Critical and high risks

Top critical risks are TH-SPF-001/003, TH-TMP-001/006/007/010/013/014, TH-ID-001..005/007/009, TH-EOP-001/003/004/006..009, TH-PRIV-001/002/004, TH-SUP-001/003. They require preventive, detective, and recovery controls plus negative/fault-injection evidence before production.

Top high risks include tenant spoofing, anonymous-token replay, QR tampering/abuse, cryptographic tampering, unsafe PDF/Blob operations, delivery ambiguity, backup compromise, denial-of-service families, temporary-assignment persistence, CAPTCHA accessibility/privacy, and supply-chain pipeline compromise.

## Residual risk and approvals

- Synthetic-data-only use temporarily reduces patient harm from incomplete retention, cryptography, provider, backup, and operational controls; it does not validate them for production.
- Hospital Security approval is required for DEC-017, DEC-023, DEC-025, DEC-027..029 and residual privileged-access, key, network, incident, and supply-chain risks.
- Hospital Privacy/Legal approval is required for contact purpose/notices, retention/disposition/legal hold, providers, exports/reports, telemetry, backups, and production patient data under DEC-021/022/030/031.
- Risks are not accepted merely by appearing here. Production residual-risk acceptance requires a named owner and dated evidence.
