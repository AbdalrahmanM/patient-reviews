# Senior Management Wireframes - Version 1

## Audience and boundary

Senior Management is a shared-dashboard grouping, not an RBAC role. This document primarily describes `GENERAL_MANAGER` read-only global views. `CHIEF_MEDICAL_OFFICER` uses the same design language only within authorized medical/doctor scope and the additional rules in `CHIEF_MEDICAL_OFFICER_WIREFRAMES_V1.md`. Every aggregate is scope-filtered before calculation. Executive screens are decision-oriented and avoid operational editing.

## Screen catalog

| Screen ID | Purpose and content | Authorization/privacy | States and traceability |
| --- | --- | --- | --- |
| `SM-DASH-001` | Executive overview: overall satisfaction score, top-box rate, low-rating rate, open/resolved/closed cases, closure rate, average resolution time | `report.read`; authorized global/medical scope; metric dictionary; no true participation rate | Loading/partial/stale; `GetApprovedKPIs`; WF-REPORT-004/005/008; TH-ID-004; metric/scope tests |
| `SM-COMP-001` | Department selector and comparison; applied metric/period/scope visible | GM Global; CMO only simultaneously authorized medical dimensions; selector never reveals unavailable departments | Empty comparison/forbidden scope; `GetDepartmentComparison`; WF-REPORT-005; TH-EOP-006/008; cross-scope tests |
| `SM-TREND-001` | Weekly and monthly trends with exact period, previous period and null states | `report.read`; Europe/Istanbul calendar; full precision/two-decimal display | Loading/no data/partial; `GetTrends`; WF-REPORT-002/003; TH-TMP-009; boundary tests |
| `SM-LOC-001` | Location and floor comparison; floor never expands department access | `report.read`, authorized scope | Empty/forbidden/partial; `GetLocationFloorComparison`; WF-REPORT-004/008; TH-ID-004; scope-first aggregation tests |
| `SM-HEAT-001` | Department/floor heatmap with metric selector, labels and accessible data table | Authorized dimensions only; color plus value/pattern; null differs from zero | No data/high contrast/large text; comparison APIs; WF-REPORT-005; TH-ID-004; chart/table accessibility tests |
| `SM-REASON-001` | Common structured dissatisfaction reasons grouped by exact taxonomy/survey version | Counts versioned patient-selected codes; no AI/free-text inference; authorized aggregate only | Empty/partial/version group warning; report APIs; WF-REPORT-004/005; TH-ID-004; metric-version tests |
| `SM-REPORT-001` | Daily report: response count, score, distribution, low-rating cases, case counts, location/floor, lowest-average exact question | `report.read`; scope/period/cutoff/snapshot visible | Loading/pending/failed/partial; `AccessGeneratedReport`; WF-REPORT-001/009; TH-ID-005; snapshot/access tests |
| `SM-REPORT-002` | Monthly report: trends, comparisons, top-box/low-rating rates, resolution time, priority, reasons, previous month | Same; no true participation rate | Empty/generated failure/stale; WF-REPORT-002/009; TH-TMP-009/012; metric/artifact tests |
| `SM-SNAP-001` | Report snapshots/generated reports list and detail | Reauthorize original/current scope at access; immutable snapshot ID/version, artifact expiry | Pending/ready/failed/expired/forbidden; `AccessGeneratedReport`; WF-REPORT-009/012; TH-ID-005; reauthorization tests |
| `SM-EXPORT-001` | Management Excel/PDF export, print and applied-filter summary | `report.export/print`; step-up if large; plaintext phone and patient-level restricted fields excluded; CSV unavailable in V1 | Submitting/step-up/failed/ready; `RequestReportExport`; WF-REPORT-006..009; TH-TMP-010..012; export audit/formula tests |
| `SM-DRILL-001` | Drill-down boundaries from aggregate to authorized response/case summary | GM may read authorized responses/cases; CMO only doctor/medical eligible paths; phone restricted and no operational mutation | Restricted patient detail, forbidden phone/detail, safe not found; response/case read APIs; WF-AUTH-011/012; TH-ID-002..004; BOLA/doctor tests |
| `SM-STATE-001` | Report loading, empty comparison, partial data, generation failure and forbidden detail | Does not infer unavailable departments or hidden data | Canonical retry/forbidden states; FS-019/020/027/028/040; fault/accessibility tests |

## Low-fidelity executive overview

```text
+ Executive overview --------------------------------------------+
| Period: [Month]  Scope: [Authorized]  Updated: [timestamp]      |
| Applied filters: [metric] [departments]                         |
|----------------------------------------------------------------|
| Satisfaction | Top-box | Low-rating | Closure | Resolution time|
|----------------------------------------------------------------|
| Department comparison          | Weekly / monthly trend        |
| [accessible chart + data table] | [accessible chart + table]   |
|----------------------------------------------------------------|
| Open / Resolved / Closed cases  | Common structured reasons    |
+---------------------------------------------------------------+
```

Charts always include a concise textual summary and accessible table. Executive users can navigate to permitted evidence but do not receive structure-edit or default case-mutation commands.
