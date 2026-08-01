# Security Test Strategy - Version 1

## Scope and evidence model

No tests are implemented in Phase 1. This strategy maps later evidence to approved requirements, threat IDs, workflow IDs, owning modules, category, phase, and production status. Categories: **U** domain/validation unit, **I** database/integration, **C** contract, **E** E2E, **S** security, **O** operational/readiness. Status is `PLANNED`, or `PRODUCTION_GATE` where exact evidence depends on an open decision.

## Planned test catalog

| Test ID / focus | Requirements | Threats | Workflows / owner | Category / phase / evidence status |
| --- | --- | --- | --- | --- |
| ST-DOM-001 Low-rating validation/priority/all triggers | `FR-LOW-*`,`FR-CASE-005` | TH-TMP-001/002 | WF-PUBLIC-007..011, WF-CASE-001..003; Responses/Cases | U/I/E; P5-6; PLANNED |
| ST-DOM-002 Case state machine/closure/reopen/classification | `FR-CASE-006`-`010` | TH-TMP-002, TH-REP-002 | WF-CASE-005..017; Cases | U/I/E; P6-7; PLANNED |
| ST-VAL-001 External validation/size/malicious text | `SEC-DATA-001`,`NFR-PERF-003` | TH-TMP-006/014, TH-DOS-003 | public/admin/case APIs; all owners | U/C/E/S; P3-10; PLANNED |
| ST-AUTH-001 Role-permission defaults/default deny | `FR-ACTOR-*`,`SEC-AUTH-007` | TH-EOP-001/002 | WF-AUTH-007; Authorization | U/I; P3; PLANNED |
| ST-AUTH-002 Explicit deny precedence | `SEC-AUTH-008`-`009` | TH-EOP-003 | WF-AUTH-008; Authorization | U/property/I; P3; PLANNED |
| ST-AUTH-003 Typed data scope/cross-department/unit | `SEC-AUTH-004`-`009` | TH-ID-002, TH-EOP-006/007 | WF-AUTH-011, WF-CASE-017, WF-REPORT-008 | U/I/E/S; P3-8; PLANNED |
| ST-AUTH-004 Doctor eligibility/redaction | `FR-ACTOR-009`-`011` | TH-EOP-008, TH-ID-004 | WF-AUTH-012, WF-REPORT-005/008 | U/I/E/S; P3-8; PLANNED |
| ST-AUTH-005 Temporary expiry/revocation/cache | `SEC-AUTH-009`,`012` | TH-EOP-004/005 | WF-AUTH-009/010/015; Auth/Users | U/I/concurrency; P3; PLANNED |
| ST-ID-001 Issuer/audience/nonce/tenant restriction | `SEC-AUTH-002`-`003` | TH-SPF-001/002 | WF-AUTH-001/002/006; Identity | C/E/S; P3; PLANNED |
| ST-ID-002 Concurrent JIT/disabled/reactivation | `SEC-AUTH-003`,`012` | TH-SPF-001, TH-EOP-004 | WF-AUTH-003/005; Users | I/concurrency/E; P3; PLANNED |
| ST-SES-001 Fixation, rotation, renewal, sign-out/revocation | `SEC-AUTH-002`,`010` | TH-SPF-003/004 | WF-AUTH-004/013/014 | C/E/S; P3/10; PRODUCTION_GATE DEC-017 |
| ST-SES-002 Secure cookie/cache/header properties | `SEC-DATA-002` | TH-SPF-003, TH-ID-009 | WF-AUTH-004/014, WF-DATA-006 | C/E/S; P3/10; PLANNED |
| ST-SES-003 Step-up/no effect before strength | `SEC-AUTH-010` | TH-EOP-001/009 | WF-AUTH-013, WF-DATA-005 | C/I/E/S; P3/6; PRODUCTION_GATE DEC-017 |
| ST-CSRF-001 State-changing staff/session requests | `SEC-DATA-002` | TH-SPF-003, TH-TMP-014 | all staff mutations | C/E/S; P3-10; PLANNED |
| ST-XSS-001 Stored/reflected XSS and CSP | `SEC-DATA-002`,`013` | TH-TMP-006 | WF-PUBLIC-009/011, WF-CASE-012 | U/E/S/DAST; P5-10; PLANNED |
| ST-INJ-001 SQL injection corpus | `SEC-DATA-001`-`002` | TH-TMP-014 | all APIs/modules | U/I/S/SAST/DAST; P2-10; PLANNED |
| ST-INJ-002 Command injection safe adapters/renderers | `SEC-DATA-002` | TH-TMP-011/014 | WF-REPORT-006/007 | U/C/S; P7-10; PLANNED |
| ST-SSRF-001 URL/destination allowlists where relevant | `SEC-DATA-001`-`002`,`FR-INT-006` | TH-TMP-015 | WF-REPORT-009/010, future disabled | C/S; P9-10; PLANNED |
| ST-BOLA-001 IDOR/BOLA list/detail/mutation/export | `SEC-AUTH-004`-`009` | TH-ID-002, TH-EOP-007 | staff response/case/report workflows | I/E/S; P3-9; PLANNED |
| ST-QR-001 Enumeration and generic invalid privacy | `FR-QR-001`-`012` | TH-ID-006, TH-ABUSE-002 | WF-PUBLIC-001/002/020 | C/E/S/load; P4-5; PLANNED |
| ST-QR-002 Effective assignment/relink/rotation races | `FR-QR-008`-`011` | TH-TMP-003/004 | WF-ADMIN-013..017, FS-039 | I/concurrency/E; P4-5; PLANNED |
| ST-ABUSE-001 IP/source/session rate limits and shared IP | `SEC-DATA-014`-`015` | TH-DOS-001/002, TH-ABUSE-001 | WF-PUBLIC-017/018 | I/E/S/load; P5; PRODUCTION_GATE DEC-025 |
| ST-ABUSE-002 Classification/CAPTCHA escalation/accessibility | `SEC-DATA-014` | TH-ABUSE-001/005 | WF-PUBLIC-017/018 | U/C/E/S/accessibility; P5; PRODUCTION_GATE DEC-025/031 |
| ST-IDEM-001 Same-key retry/conflict/nonce replay | `FR-RESP-005`,`SEC-DATA-014` | TH-ABUSE-004, TH-REP-003 | WF-PUBLIC-015/016, WF-AUDIT-003 | U/I/concurrency/E/S; P5-6; PLANNED |
| ST-DUP-001 Duplicate content/pattern/minimum time | `SEC-DATA-014`-`015` | TH-DOS-002, TH-ABUSE-004 | WF-PUBLIC-017 | U/I/load; P5; PRODUCTION_GATE DEC-025 |
| ST-CRYPTO-001 E.164/envelope/tamper/context/version | `SEC-DATA-004`-`009` | TH-TMP-008, TH-ID-003 | WF-PUBLIC-012/013, WF-DATA-006 | U/I/property/S; P6/10; PRODUCTION_GATE DEC-023 |
| ST-CRYPTO-002 Encrypt/KV failure atomic rollback | `FR-RESP-005`,`SEC-DATA-005`-`006` | TH-DOS-005, TH-TMP-008 | FS-009/010; Contact/Responses | I/fault; P6/10; PLANNED |
| ST-PHONE-001 Mask/decrypt permission/scope/step-up/use state | `SEC-DATA-007`-`009` | TH-EOP-009, TH-PRIV-001 | WF-DATA-001..010 | U/I/E/S; P6-7; PRODUCTION_GATE DEC-017/023 |
| ST-LOG-001 Log/telemetry redaction canary scan | `SEC-DATA-013`,`SEC-AUDIT-003` | TH-ID-001/010 | WF-AUDIT-010; Audit/Telemetry | U/I/S/O; P3-10; PLANNED |
| ST-AUD-001 Required emission/transaction rollback | `SEC-AUDIT-001`-`004` | TH-TMP-007, TH-REP-001/002 | WF-AUDIT-001/003/009 | I/fault/S; P3-10; PLANNED |
| ST-AUD-002 Payload allowlist/prohibited content | `SEC-AUDIT-003` | TH-ID-001/003 | WF-AUDIT-010 | U/I/S; P3; PLANNED |
| ST-AUD-003 Append-only/read Global/access audit | `SEC-AUDIT-002`,`005` | TH-TMP-007, TH-PRIV-004 | audit API | I/E/S; P3-10; PLANNED |
| ST-OUT-001 Atomic append/rollback | `FR-INT-004`,`SEC-AUDIT-002` | TH-TMP-013 | WF-AUDIT-001..003 | I/fault; P6; PLANNED |
| ST-OUT-002 Delivery retry/replay/consumer crash/version | `FR-INT-003`-`006` | TH-TMP-013, TH-REP-004 | WF-AUDIT-004..007, FS-032 | I/C/recovery/S; P6/9; PRODUCTION_GATE DEC-019 |
| ST-REPORT-001 Metric/time-zone/scope-first queries | `FR-REPORT-002`-`007` | TH-TMP-009, TH-ID-004 | WF-REPORT-001..005/008 | U/I/E; P8-9; PLANNED |
| ST-EXPORT-001 Export permission/reauthorization/artifact access | `FR-REPORT-008`-`011` | TH-ID-005, TH-EOP-006 | WF-REPORT-006..009, FS-040 | I/E/S; P7-9; PRODUCTION_GATE DEC-020/030 |
| ST-EXPORT-002 Spreadsheet formula injection | `FR-REPORT-009`,`SEC-DATA-002` | TH-TMP-010 | WF-REPORT-006 | U/C/S; P7-9; PLANNED |
| ST-EXPORT-003 PDF rendering/malicious text/resource bounds | `FR-REPORT-009`,`NFR-PERF-003` | TH-TMP-011, TH-DOS-003/004 | WF-REPORT-007 | C/S/load; P7-9; PLANNED |
| ST-WORK-001 Lease/duplicate/restart/stage recovery | `FR-NOTIFY-007`,`NFR-AVAIL-002` | TH-REP-004, TH-DOS-004 | WF-REPORT-011..015, FS-030/031 | I/concurrency/recovery; P9; PRODUCTION_GATE DEC-019 |
| ST-MAIL-001 Safe summary/recipient/partial delivery | `FR-NOTIFY-003`-`006` | TH-ID-007 | WF-REPORT-010..012 | C/E/S; P9; PRODUCTION_GATE DEC-018/019 |
| ST-FAIL-001 Forty failure scenarios consistency assertions | applicable families | all mapped threats | FS-001..040; all | I/E/fault/recovery; P3-10; PLANNED |
| ST-SCA-001 Dependency/provenance/SBOM scanning | `NFR-OPS-001` | TH-SUP-001/002 | Platform | SCA/O; P2-10; PLANNED |
| ST-SECRET-001 Repository/image/config secret scan | `SEC-DATA-002`,`NFR-OPS-001` | TH-ID-009, TH-SUP-002 | Platform | scan/O; P2-11; PLANNED |
| ST-SAST-001 Static analysis/security rules | `SEC-DATA-001`-`002` | TH-TMP-006/014/015 | all code later | SAST; P2-10; PLANNED |
| ST-DAST-001 Staging dynamic scan | `SEC-DATA-002` | TH-TMP-006/014/015, TH-ID-006 | Web/API | DAST; P10; PRODUCTION_GATE DEC-027/029 |
| ST-CONT-001 Container/image scan | `NFR-OPS-001` | TH-SUP-001/002 | Web/API/Worker images | scan; P10-11; PLANNED |
| ST-PEN-001 Independent penetration checklist/test | security requirement families | critical/high register | full system | S/O; P10-12; PRODUCTION_GATE DEC-029 |
| ST-BACKUP-001 Backup access/restore/disposition verification | `NFR-AVAIL-001`,`SEC-DATA-011` | TH-ID-008, TH-PRIV-002 | Platform/data | O/recovery; P10-12; PRODUCTION_GATE DEC-021/028 |

## Test data and execution controls

Use synthetic, clearly non-identifiable fixtures only until formal approval. Tests must assert negative paths and absence of sensitive values in logs/events/artifacts. Security tests run in isolated Development/Staging registrations/databases/keys and never probe production without explicit authorization. Fuzz/load/DAST/penetration work requires scoped rules of engagement and safety limits.

## Traceability maintenance

When tests are implemented, replace `PLANNED` with concrete test paths/IDs, execution results, tool versions, evidence date, reviewer, and residual-risk decision. A passing control test does not close the production decision that supplies its configuration.
