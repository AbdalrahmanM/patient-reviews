# Chief Medical Officer Wireframes - Version 1

## Access boundary

`CHIEF_MEDICAL_OFFICER` requires `doctor_response.read`, an active medical assignment, authorized scope, independent doctor-data eligibility and no explicit deny for every doctor-detail path. Version 1 evaluates doctor-service experience by department, unit or location and never a named physician. Non-doctor data outside assigned scope is denied.

## Screen catalog

| Screen ID | Purpose and content | Authorization / states | API, workflows, threats and planned tests |
| --- | --- | --- | --- |
| `CMO-DASH-001` | Doctor-service evaluation overview and KPI cards: authorized response count, satisfaction, top-box, low-rating, case status and resolution | `report.read` + doctor eligibility and medical scope; missing eligibility -> forbidden, not empty | `GetApprovedKPIs`; WF-AUTH-012, WF-REPORT-005/008; TH-EOP-008, TH-ID-004; eligibility/scope negative tests |
| `CMO-RESP-001` | Doctor-response summaries with exact service/location context and version grouping | `doctor_response.read`; no named physician field/filter; loading/empty/forbidden | `ListScopedResponses`, `ViewScopedResponse`; WF-AUTH-012; TH-ID-002/004; redaction/BOLA tests |
| `CMO-COMP-001` | Location comparison and medical-service trends | `report.read`, authorized medical dimensions only; applied scope/period visible; empty/null/partial states | `GetTrends`, `GetLocationFloorComparison`; WF-REPORT-003/005/008; TH-TMP-009, TH-ID-004; metric/scope tests |
| `CMO-CASE-001` | Low-rating doctor-service case list and case detail; priority/status, triggers, activity, complaint classification | `case.read`, medical scope + eligibility. Commands require separate explicit permissions; phone decryption is not eligible for CMO under approved baseline | case APIs; WF-CASE-004..017; TH-EOP-007/008; command/phone denial tests |
| `CMO-CLASS-001` | Complaint classification presentation/action where future explicit DQ-001 permission permits | Classification is separate and never automatic; default action unavailable until DQ-001 approval | `ClassifyComplaint`; WF-CASE-013/014; TH-EOP-001; default-deny/audit tests |
| `CMO-REPORT-001` | Doctor-service daily/monthly reports, generated snapshots, Excel/PDF export and print | `report.read/export/print`, medical scope; step-up if large; no phone; pending/failed/expired | report/export APIs; WF-REPORT-001..009; TH-ID-005, TH-TMP-010..012; artifact tests |
| `CMO-ELIG-001` | Eligibility check/interruption before any doctor view | Missing/expired/revoked eligibility yields generic forbidden without confirming data exists; refresh after policy change | Authorization evaluation; WF-AUTH-007..012/015; TH-EOP-003..008; expiry/revocation/cache tests |
| `CMO-STATE-001` | Restricted non-doctor data, missing eligibility, forbidden, empty and no named-physician evaluation state | Empty means authorized query has no data; forbidden means policy denial. Search/selectors contain no physician dimension | canonical errors; FS-024..026/040; TH-ID-002/004; privacy-safe state tests |

## Low-fidelity overview

```text
+ Doctor-service overview ---------------------------------------+
| Medical scope: [Authorized locations]   Period: [range]        |
| [Satisfaction] [Top-box] [Low-rating] [Open cases]              |
|----------------------------------------------------------------|
| Service trend                    | Location comparison          |
| [chart + accessible table]       | [chart + accessible table]  |
|----------------------------------------------------------------|
| Low-rating doctor-service cases (no named physician dimension) |
+---------------------------------------------------------------+
```

Any route or report that would require a named physician is labeled “Not part of Version 1” in design documentation and has no navigation, filter, API call or placeholder data field.
