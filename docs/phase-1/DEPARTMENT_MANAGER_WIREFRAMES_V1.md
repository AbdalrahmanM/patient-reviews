# Department Manager Wireframes - Version 1

## Access boundary

`DEPARTMENT_MANAGER` sees only explicitly assigned departments and approved descendants. No selector, count, response, case, report, search result, export or error may disclose another department. Doctor-evaluation details are denied. Hidden controls are not authorization; every operation is backend checked.

Default grants include `department.read`, `response.read`, `response.export`, `case.read`, `case.add_internal_note`, `report.print` and `notification.read` within assigned scope. Assignment, status, contact recording, close/reopen, complaint classification, masked phone and phone decryption are not automatically granted. Screens show those commands only after the exact explicit eligible grant; the API still rechecks.

## Screen catalog

| Screen ID | Purpose and components | Permission/scope and sensitive rules | States, API/workflow/threat/tests |
| --- | --- | --- | --- |
| `DM-DASH-001` | Department overview with authorized department label, response count/approved KPI summary, low-rating and case status cards, notifications | Assigned scope only; doctor data absent; cards do not imply report permission | Loading/partial/no data/stale; `ListOrganizationStructure`, scoped response/case queries; WF-CASE-004, WF-AUTH-011/012; TH-ID-002/004; scope/doctor negative E2E |
| `DM-RESP-001` | Scoped response list; date, location, floor, rating and low-rating filters; applied-filter chips | `response.read`, Assigned; filter values server-scoped; contact masked only with separate grant | Loading, empty/no results, forbidden department, stale; `ListScopedResponses`; WF-AUTH-011; TH-ID-002; filter/count/BOLA tests |
| `DM-RESP-002` | Response detail: exact version/context, ratings, structured dissatisfaction reason, patient comment, response/case distinction, contact requested/not requested | `response.read`, object scope; no doctor detail; sensitive comment not in telemetry | Not found after safe lookup, forbidden, session expired; `ViewScopedResponse`; WF-CASE-004, WF-AUTH-011/012; TH-TMP-006, TH-ID-002; XSS/redaction tests |
| `DM-PHONE-001` | Masked phone state, decrypt request, step-up interruption and temporary plaintext view | Masked requires `phone.masked_read`; decrypt requires explicit eligible `phone.decrypt` + object scope + active consent + step-up + audit. Neither is a default DM grant | No contact/withdrawn/forbidden/step-up/crypto failure/temporary expiry; `RequestPhoneDecryption`; WF-DATA-001..010; TH-ID-003, TH-EOP-009; no-KV-on-deny/cache/audit tests |
| `DM-CASE-001` | Case list with case number, priority, status, age, assignment, contact state and filters | `case.read`, Assigned; doctor case/detail denied; phone never in list | Loading/no data/no results/forbidden/stale; `ListScopedCases`; WF-CASE-004/017; TH-ID-002, TH-EOP-007/008; list scope tests |
| `DM-CASE-002` | Case detail: response summary, all triggers, priority, status, assignment, complaint classification, resolution and immutable activity timeline | `case.read`, object scope; complaint is separate label; sensitive timeline minimized | Loading, concurrent refresh, withdrawn contact, forbidden; `ViewCase`; WF-CASE-001..004/015; TH-TMP-002/007; history/doctor-redaction tests |
| `DM-CASE-003` | Assignment, internal note, contact workflow and classification action region | Note uses default `case.add_internal_note`; assignment/contact/classification require explicit permissions (classification DQ-001). Every command object-scoped and audited/activity-recorded | Command hidden/gated plus API forbidden; validation/conflict; `AssignCase`, `AddInternalNote`, `RecordContactOutcome`, `ClassifyComplaint`; WF-CASE-005/012..014; TH-EOP-001/007; permission matrix tests |
| `DM-CASE-004` | Status transitions, resolution summary, close and reopen reason | `case.update_status`, `case.close`, `case.reopen` only when explicitly granted; allowed state machine only | Invalid transition, `VERSION_CONFLICT`, stale data, confirmation; `UpdateCaseStatus`; WF-CASE-006..011/016; TH-TMP-002, TH-REP-002; state/concurrency tests |
| `DM-PRINT-001` | Individual response print and case print previews with context, filters/source, confidentiality and masking | Response print via authorized response export/print contract; case print requires object read and approved print policy; plaintext phone always excluded | Loading/empty/generation failure/forbidden; `ExportScopedResponses` or governed print; WF-REPORT-007/008; TH-ID-005; print scope/RTL/masking tests |
| `DM-EXPORT-001` | Excel/PDF response export and generated-report access status | `response.export`, Assigned; large export step-up. Generated report requires `report.read` plus applicable access, which is **not a default DM grant**; show forbidden/unavailable by default. No CSV/plaintext phone | Pending/ready/failed/expired/forbidden; `ExportScopedResponses`, `AccessGeneratedReport`; WF-REPORT-006..009; TH-TMP-010..012, TH-ID-005; formula/access tests |
| `DM-REPORT-001` | Department, location and floor breakdown with approved metrics and applied filters | `report.print` supports authorized print; interactive report read requires an explicit approved `report.read` grant. Floor never broadens department scope | Null vs zero, no data, partial, forbidden; report comparison operations; WF-REPORT-004/008; TH-ID-004; scope-first metric tests |
| `DM-STATE-001` | Shared no-data, forbidden-department, session-expired, stale and retry states | Clears out-of-scope cached names/counts and decrypted phone immediately | Canonical `FORBIDDEN`, `DATA_SCOPE_FORBIDDEN`, `AUTHENTICATION_REQUIRED`, `VERSION_CONFLICT`; FS-023..026/037/038/040; accessibility/fault tests |

## Low-fidelity layouts

### DM-RESP-001

```text
+ Department overview / Responses -------------------------------+
| Scope: [Assigned department]   Period: [date range]             |
| Filters: Location | Floor | Rating | Low rating [Apply]         |
| Applied: [date] [location] [low-rating]                         |
|----------------------------------------------------------------|
| Date      Context       Rating   Low rating   Contact   Case    |
| -- authorized rows only; no phone and no doctor detail --      |
+---------------------------------------------------------------+
```

### DM-CASE-002

```text
+ FollowUpCase [safe case number] -------------------------------+
| Priority: HIGH   Status: IN_REVIEW   Scope: authorized context |
| Origin: Survey response   Complaint: Not classified            |
| Ratings / structured reason / patient comment                  |
| Contact: Requested   Phone: [Masked / gated decrypt]            |
|----------------------------------------------------------------|
| Allowed actions: [Add note] [other explicitly granted actions] |
| Activity timeline (append-only)                                |
+---------------------------------------------------------------+
```

## Responsive and interaction notes

Lists become labeled cards on mobile; filters move to an accessible drawer and always show applied state. Case actions remain in normal reading order; temporary phone plaintext is never sticky, printable or retained across navigation. At conflict, refresh the authorized current state and let the user reapply safe input rather than overwriting.
