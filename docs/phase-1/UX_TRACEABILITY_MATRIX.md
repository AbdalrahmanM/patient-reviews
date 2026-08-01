# UX Traceability Matrix - Version 1

## Method

Every range below is inclusive: each requirement ID in the range inherits the complete row mapping. This matrix dispositions the complete authoritative inventory of **171 requirements across 23 families**: UX-applicable requirements have concrete mappings, while pure platform/integration implications are explicitly dispositioned rather than silently omitted. `NFR-I18N-001` through `NFR-I18N-006` are UX-applicable and are included. The earlier 165/22-family result was a validation-matcher defect, not an exclusion rule or coverage gap; see `SRS_TRACEABILITY_RECONCILIATION.md`. Screen IDs resolve in the Phase 1C wireframe files; state IDs resolve in `INTERACTION_AND_STATE_CATALOG_V1.md`.

Abbreviations: **AX** accessibility check in `ACCESSIBILITY_AND_LOCALIZATION_V1.md`; **RB** responsive rule in `RESPONSIVE_BEHAVIOR_V1.md`; **P** implementation phase.

## Patient, survey and QR interactions

| Requirement ID(s) | Actor / screen ID | Wireframe section; component/pattern | API operation; workflow | Threat/control; state | Accessibility / localization / responsive | Planned implementation test; phase |
| --- | --- | --- | --- | --- | --- | --- |
| `FR-UI-001` | Patient; all `PT-*` | Patient hybrid mobile flow; single-column form | all public operations; WF-PUBLIC-001..020 | TH-DOS-003, TH-ABUSE-005; UX-ST-001..015/020/024..029/038..043 | AX-001..015; TR/AR/EN + RTL; patient-width/rating RB | Mobile/a11y/E2E; P5 |
| `FR-ACTOR-001` | Patient; `PT-QR-001`..`PT-SUCCESS-002` | No-sign-in public flow | public API; WF-PUBLIC-001..020 | TH-SPF-004; UX-ST-020/025 | AX-001/002/005; explicit locale; mobile | Public auth-absence/session E2E; P5 |
| `FR-SURVEY-001`-`006` | SA; `AD-SURVEY-001`..`006` | Template/draft/editor/managed content | survey staff operations; WF-ADMIN-001..011 | TH-TMP-005/006; UX-ST-014/021/036/037 | AX-001/002/006/011..013; locale editor; form/table RB | Survey lifecycle/i18n E2E; P4 |
| `FR-SURVEY-LC-001`-`007` | SA; `AD-SURVEY-004`..`006` | Readiness, immutable publish, history/withdraw | preview/publish/withdraw; WF-ADMIN-006..011 | TH-TMP-005, TH-REP-001; UX-ST-010/011/021/037 | AX-002/005/006/011/012; DEC-031; dialog/history RB | Immutability/readiness/concurrency; P4 |
| `FR-QR-001`-`012` | Patient/SA; `PT-QR-001/002`, `PT-ERROR-006`, `AD-QR-001`..`003` | Opaque resolution; inventory/history/lifecycle | QR public/admin operations; WF-PUBLIC-001/002/020, WF-ADMIN-012..017 | TH-ID-006, TH-ABUSE-002, TH-TMP-003/004; UX-ST-020/038 | AX-001/005/011/012; generic localized unavailable; mobile/card RB | ST-QR-001/002, abuse/privacy E2E; P4-5 |
| `FR-PATIENT-001`-`008` | Patient; `PT-LANG-*`, `PT-INTRO-*`, `PT-SURVEY-*`, `PT-CONTACT-*`, `PT-SUBMIT-*` | Locale, intro/privacy, ratings, optional contact | public API; WF-PUBLIC-003..019 | TH-PRIV-001, TH-TMP-001/006; UX-ST-001..015/024..029 | AX-001..015; managed TR/AR/EN; patient RB | Mobile/a11y/privacy E2E; P5-6 |
| `FR-RESP-001`-`006` | Patient/staff; `PT-SUBMIT-*`, `PT-ERROR-*`, `DM-RESP-*` | Exact version, typed response, idempotency/result | Submit/list/view/export; WF-PUBLIC-006/007/015/016/020 | TH-TMP-001, TH-REP-003; UX-ST-010/011/014/021/042/043 | AX-004/005/011; localized errors; slow/offline RB | ST-DOM-001, ST-IDEM-001, atomicity; P5-7 |
| `FR-LOW-001`-`009` | Patient/staff; `PT-SURVEY-005`, `PT-LOW-001`..`007`, response/case screens | Inline structured reason + mandatory explanation; priority/case distinction | Submit/view; WF-PUBLIC-007..011, WF-CASE-001..003 | TH-TMP-001/002/006; UX-ST-005/014 | AX-003/004/011/012; versioned translations; conditional RB | ST-DOM-001, XSS/a11y E2E; P4-6 |

## Staff roles, authorization and organization

| Requirement ID(s) | Actor / screen ID | Wireframe section; component/pattern | API operation; workflow | Threat/control; state | Accessibility / localization / responsive | Planned implementation test; phase |
| --- | --- | --- | --- | --- | --- | --- |
| `FR-UI-002`-`003` | All staff; all `AD/DM/SM/CMO/QPE-*` | One dashboard; role-navigation matrix | all staff APIs; WF-AUTH-007..015 | TH-EOP-001..008; UX-ST-018/024/026 | AX-001/002/006; localized chrome; sidebar/drawer RB | Role-route E2E; P3-9 |
| `FR-ACTOR-002`-`011` | Five roles; role wireframe sets | Role-aware pages and doctor restrictions | protected APIs; WF-AUTH-007..012 | TH-ID-002/004, TH-EOP-002/006/008; UX-ST-018 | AX-001/002; staff locale parity; all staff RB | ST-AUTH-001..004, doctor negative matrix; P3-8 |
| `FR-ORG-001`-`005` | SA/GM/CMO/DM; `AD-ORG-*`, `DM-DASH-001`, `SM-COMP-001` | Structure management/read and immutable context | organization operations; WF-ADMIN-013/014/017, WF-AUTH-011 | TH-TMP-003, TH-ID-002; UX-ST-014/016/021 | AX-001/002; wrap labels; form/table/card RB | Relationship/scope/history E2E; P3-6 |
| `SEC-AUTH-001`-`003` | Patient/staff; patient all, staff sign-in/session states | No patient auth; Entra sign-in/JIT/profile | identity/session operations; WF-AUTH-001..006 | TH-SPF-001..004; UX-ST-024/025 | AX-002/005; localized safe auth errors; all RB | ST-ID-001/002, ST-SES-001/002; P3/5 |
| `SEC-AUTH-004`-`009` | Staff; every staff screen | Backend permission/assignment/deny/scope/eligibility | every protected operation; WF-AUTH-007..012/015 | TH-ID-002/004, TH-EOP-002..008; UX-ST-018/019/035 | AX-002/005; no out-of-scope copy; filters/navigation RB | ST-AUTH-001..005, ST-BOLA-001; P3-9 |
| `SEC-AUTH-010`-`012` | SA/eligible staff; `AD-ORG-002`, `AD-USER-002`, `DM/QPE-PHONE-001`, export screens | Step-up/session expiry/disablement | sensitive staff operations; WF-AUTH-005/010/013..015 | TH-SPF-003, TH-EOP-001/004/009; UX-ST-024/026 | AX-005/006; localized challenge; dialog/return RB | ST-SES-001/003, ST-PHONE-001; P3-10 |

## Case, phone and sensitive-data interactions

| Requirement ID(s) | Actor / screen ID | Wireframe section; component/pattern | API operation; workflow | Threat/control; state | Accessibility / localization / responsive | Planned implementation test; phase |
| --- | --- | --- | --- | --- | --- | --- |
| `FR-CASE-001`-`010` | Authorized staff; `DM-CASE-*`, `CMO-CASE/CLASS-*`, `QPE-CASE/CLASS-*` | Case list/workspace, state machine, notes, activity, complaint distinction | case APIs; WF-CASE-001..017 | TH-TMP-002/006/007, TH-REP-002, TH-EOP-007; UX-ST-021..023 | AX-001/002/004/005; exact terminology; table/card/timeline RB | ST-DOM-002, authorization/concurrency E2E; P6-8 |
| `SEC-DATA-001`-`003` | All actors/screens | Input/error/safe transport presentation | all APIs; all external workflows | TH-TMP-006/014, TH-ID-001; UX-ST-014/015 | AX-004/005/007; privacy-safe localization; form RB | ST-VAL/XSS/INJ; P3-10 |
| `SEC-DATA-004`-`009` | Patient/eligible SA/DM/QPE; `PT-CONTACT-*`, `DM-PHONE-001`, `QPE-PHONE-001` | Optional phone, mask, step-up decrypt temporary state | Submit/decrypt; WF-PUBLIC-012..014, WF-DATA-001..010 | TH-ID-003, TH-EOP-009, TH-PRIV-001; UX-ST-032..034 | AX-002/004/005/006; phone bidi/format; form/dialog RB | ST-CRYPTO-001/002, ST-PHONE-001; P5-7/10 |
| `SEC-DATA-010`-`012` | Patient/staff; privacy notice/contact/case/export screens | Synthetic/legal gate, withdrawal/disposition presentation | contact/privacy contracts; WF-DATA-009..011 | TH-PRIV-001/002; UX-ST-034 | AX-011/012/014; notice version; print RB | Consent/withdrawal/retention-state tests; P5-12 |
| `SEC-DATA-013`-`016` | All actors; errors/exports/public QR | No sensitive logs/URLs; abuse and safe errors | public/staff/export operations; WF-AUDIT-010, WF-PUBLIC-001..018 | TH-ID-001/006, TH-ABUSE-001..005; UX-ST-020/038..041 | AX-004/005/011; localized privacy-safe errors; slow RB | ST-LOG-001, ST-QR/ABUSE; P3-10 |
| `SEC-AUDIT-001`-`006` | SA and all protected actors; `AD-AUDIT-*`, every sensitive command | Safe audit list/detail and action evidence | `ReadAuditEvents`/protected ops; WF-AUDIT-001..010 | TH-TMP-007/013, TH-REP-001/002, TH-ID-001; UX-ST-018 | AX-001/002/010; safe labels; table/card RB | ST-AUD-001..003; P3-10 |

## Reporting, notification, print and export interactions

| Requirement ID(s) | Actor / screen ID | Wireframe section; component/pattern | API operation; workflow | Threat/control; state | Accessibility / localization / responsive | Planned implementation test; phase |
| --- | --- | --- | --- | --- | --- | --- |
| `FR-REPORT-001`-`007` | SA/GM/CMO/QPE and eligible DM; `SM-*`, `CMO-DASH/COMP/REPORT-*`, `QPE-DASH/REPORT-*`, `DM-REPORT-001` | KPIs, daily/monthly, trends/comparison/heatmap/reasons | KPI/trend/comparison/report access; WF-REPORT-001..005/008/009 | TH-TMP-009, TH-ID-004; UX-ST-008/016/017/030/031/035 | AX-005/007/010..014; locale/Istanbul; chart/table RB | ST-REPORT-001; P8-9 |
| `FR-REPORT-008`-`011` | Authorized roles; `DM-PRINT/EXPORT-*`, `SM-EXPORT/SNAP-*`, `CMO-REPORT-001`, `QPE-EXPORT-001` | Print/export/generated artifact, scope/filter/snapshot | export/artifact APIs; WF-REPORT-006..009 | TH-TMP-010..012, TH-ID-005; UX-ST-010/026/031 | AX-006/010/012/014; RTL print; export RB | ST-EXPORT-001..003; P7-9 |
| `FR-NOTIFY-001`-`007` | Authorized staff; dashboards/notifications/report states | In-app case indicator, detail-free report delivery and partial failure | notification/internal operations; WF-CASE-004, WF-REPORT-010..015 | TH-ID-007, TH-REP-004; UX-ST-030/031 | AX-005; localized status; responsive notification center | ST-MAIL-001, ST-WORK-001; P7/9 |
| `NFR-ACCESS-001`-`003` | All actors/screens and `PX-*` | Semantic components, errors, print | all UI/API state mapping; all workflows | TH-TMP-006, TH-ABUSE-005; all states | AX-001..015; all locales; all RB | Automated/manual accessibility; P4-9 |
| `NFR-I18N-001`-`006` | Patient/SA/report users; `PT-LANG/A11Y-*`, `AD-SURVEY-003/004`, `PX-*` | Locale selection, managed content, RTL/print | presentation/translation/report APIs; WF-PUBLIC-004/005/008..011/018/019, WF-ADMIN-005..008 | TH-TMP-006, TH-ABUSE-005; UX-ST-014/020/039/040 | AX-011..015; TR/AR/EN + no silent fallback; RTL RB | Locale/native/visual E2E; P4-5/9; DEC-031 |
| `NFR-PERF-001`-`004` | Patient/report users; `PT-NET-*`, report generation states | One-minute hybrid flow, bounded forms, async reports | public/report APIs; WF-PUBLIC-001..020, WF-REPORT-001..015 | TH-DOS-001..005; UX-ST-008..010/027..031 | AX-005/008/009; all locales; slow/offline RB | Timed usability/load/recovery; P5/9/12 |
| `NFR-AVAIL-001`-`002` | All actors; retry/terminal/report states | Safe outage/recovery without false success | all affected operations; FS-001..040 | TH-DOS-004/005, TH-REP-004; UX-ST-015/027..031 | AX-005; localized safe failure; responsive status | ST-FAIL-001/ST-WORK/BACKUP; P9-12 |

## Scope and exclusion dispositions

| Requirement family | UX disposition |
| --- | --- |
| `FR-SCOPE-001`-`008` | No new screen behavior beyond one Web/API/Worker boundary; Phase 1C creates documentation only and preserves Modular Monolith/Azure target. |
| `NFR-OPS-001` | Staff failure states expose safe correlation/status only; operational owners/values remain DEC-029 and outside user navigation. |
| `FR-INT-001`-`006` | No external connector UI in Version 1; only report/outbox-safe status where internal operations require it. |
| `FR-EXCL-001`-`012` | No HIS, Power BI, SMS/WhatsApp, visit token, native app, AI analysis, named physician, DM survey editing, true participation rate, Microservices or automatic language detection screen/control/placeholder is present. |

## Completeness statement

All 171 SRS requirements across 23 families are either mapped to a concrete Phase 1C screen/state/pattern or explicitly dispositioned above. There are no identifiers excluded from UX coverage, no missing IDs and no duplicate coverage ranges. Implementation tests remain planned; this matrix does not claim runtime evidence.
