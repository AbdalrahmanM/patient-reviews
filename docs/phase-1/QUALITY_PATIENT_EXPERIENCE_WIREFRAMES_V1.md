# Quality / Patient Experience Wireframes - Version 1

## Access boundary

`QUALITY_PATIENT_EXPERIENCE` works only in authorized non-doctor case/report scope. It must not see doctor-evaluation details through responses, cases, reports, notifications, counts, exports or deep links. Default grants include `case.read`, `case.update_status`, `case.add_internal_note`, `report.read` and `notification.read` in non-doctor scope. Phone and complaint actions remain separately gated; report export is not a default grant.

## Screen catalog

| Screen ID | Purpose and content | Permission/scope and sensitive rules | States, API/workflow/threat/tests |
| --- | --- | --- | --- |
| `QPE-DASH-001` | Authorized daily overview: daily low-rating count, open/resolved/closed, resolution time and delivery status | `report.read`, non-doctor assigned scope; metric scope before aggregation; no doctor counts | Loading/partial/no data; KPI/report APIs; WF-REPORT-001/004/008; TH-ID-004, TH-EOP-008; doctor-exclusion tests |
| `QPE-QUEUE-001` | Follow-up queue with response/case distinction, priority, status, age, contact-request state, department and filters | `case.read`, non-doctor scope; filter options/counts scoped; no general response navigation | Empty/no results/stale/forbidden; `ListScopedCases`; WF-CASE-004/017; TH-ID-002/004; BOLA/filter tests |
| `QPE-CASE-001` | Case detail: triggers, structured reasons, patient comment, context, priority/status, assignment, internal notes, activity and resolution time | `case.read`, object scope; doctor fields removed before response; complaint classification shown only where authorized | Loading/withdrawn/forbidden/concurrent refresh; `ViewCase`; WF-CASE-001..004/015; TH-TMP-006/007; redaction/history tests |
| `QPE-CASE-002` | Add internal note and approved status transition | `case.add_internal_note`/`case.update_status`; exact lifecycle/object scope; close/reopen/assign/contact commands separately granted | Validation, invalid transition, version conflict, stale; `AddInternalNote`, `UpdateCaseStatus`; WF-CASE-006..012/016; TH-TMP-002; state/concurrency tests |
| `QPE-PHONE-001` | No-contact, contact requested, masked phone, decrypt/step-up/temporary view and withdrawal state | `phone.masked_read` and eligible `phone.decrypt` are explicit, not defaults; object scope, active use, purpose, step-up, audit; plaintext never export/print | No contact/withdrawn/forbidden/step-up/KV failure/temporary expiry; WF-DATA-001..010; TH-ID-003, TH-PRIV-001; decryption policy tests |
| `QPE-CONTACT-001` | Contact activity and outcome timeline | `case.record_contact` explicit default-denied permission; active consent/use required; contact outcome append-only | Command unavailable/forbidden, validation, conflict; `RecordContactOutcome`; WF-CASE-007/008, WF-DATA-010; TH-PRIV-001; withdrawal/no-grant tests |
| `QPE-CLASS-001` | Complaint classification display/action where DQ-001 later permits | Separate from low-rating/case; explicit permission, object scope and audit; no automatic classification | Read-only/unavailable/forbidden/conflict; `ClassifyComplaint`; WF-CASE-013/014; TH-EOP-001; default-deny tests |
| `QPE-REPORT-001` | Daily/monthly report with structured dissatisfaction reasons and department scope | `report.read`, non-doctor authorized scope; exact period/filters/snapshot; no free-text inference/AI | Loading/no data/partial/generated-delivery failure; report APIs; WF-REPORT-001..005/009..012; TH-ID-004/007; metric/delivery tests |
| `QPE-EXPORT-001` | Export/print presentation and rule explanation | No default `report.export` or `report.print` grant for QPE. Buttons absent by convenience and API forbidden unless future approved explicit grant; standard outputs exclude plaintext phone and doctor data | Forbidden/pending/failed only when applicable; `RequestReportExport`; WF-REPORT-006..009; TH-ID-005; negative authorization tests |
| `QPE-STATE-001` | Doctor restriction, forbidden, no data, no results, session expiry, stale data and delivery failure | Clears protected content on access change; forbidden never confirms doctor case/data existence | canonical errors; FS-018/019/023..026/038/040; TH-EOP-004/008; fault/session/accessibility tests |

## Low-fidelity follow-up queue

```text
+ Follow-up queue ------------------------------------------------+
| Scope: [Authorized non-doctor departments]  Date: [range]      |
| Filters: Priority | Status | Contact requested | Department     |
|----------------------------------------------------------------|
| Case       Priority   Status       Age       Contact            |
| [authorized non-doctor rows only]                               |
|----------------------------------------------------------------|
| Selected case: Survey response origin -> FollowUpCase timeline  |
| [Add note] [Allowed status change] [Other explicitly granted]   |
+---------------------------------------------------------------+
```

Doctor-evaluation navigation, filters, counts, chart series and detail fields are absent for QPE and backend-negative tested. A broad department or case assignment cannot override this independent restriction.
