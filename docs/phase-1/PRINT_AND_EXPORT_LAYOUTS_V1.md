# Print and Export Layouts - Version 1

## Governing rules

All print/export generation applies backend permission, active assignment, authorized scope, doctor eligibility where applicable and explicit deny **before** data selection. Generation and access are audited; artifacts are reauthorized at access. Standard exports never contain plaintext phone values. CSV is not a Version 1 output under `API_BOUNDARIES_V1.md`; “CSV where permitted” therefore resolves to **not permitted in Version 1**.

## Layout catalog

| Layout ID / output | Required content and presentation | Authorization and sensitive-data rule |
| --- | --- | --- |
| `PX-RESP-001` Individual response print | Title, generated timestamp, exact survey version, submitted period/time, authorized department/unit/floor/location/QR-source context, ratings, structured reason, patient comment, contact-request state, applied context, page number/confidentiality | `response.read` plus permitted print/export path; doctor eligibility if applicable; phone always excluded, including masked/plaintext/ciphertext |
| `PX-CASE-001` FollowUpCase print | Case number, priority/status, source context, triggers, response/case/complaint distinction, authorized timeline, resolution summary, generation metadata | `case.read` object scope plus approved print permission; phone always excluded; contact state may be shown without value |
| `PX-DEPT-001` Department report | Approved KPIs, period, filters, authorized scope, location/floor breakdown, reason codes, chart alternatives | `report.read/print`, assigned/global scope; no patient-level restricted content unless explicitly approved layout |
| `PX-DAILY-001` Daily report | Required daily metrics, exact question version with lowest average, snapshot/version/cutoff | `report.read/print`; per-recipient scope; no patient detail/phone |
| `PX-MONTH-001` Monthly report | Trends, department/location/floor comparisons, top-box/low-rating, resolution time, priorities, structured reasons, previous month | Same; no true participation rate; no phone |
| `PX-EXEC-001` Executive report | Decision-oriented KPI summary, comparisons/trends/heatmap alternative, applied scope/period | GM global or CMO medical scope as authorized; restricted patient detail and phone absent |
| `PX-DOCTOR-001` Doctor-service report | Doctor-service KPIs, locations/trends/case aggregate, explicit “no named physician evaluation” boundary | `doctor_response.read` + eligibility + medical scope; no named physician, phone or unrelated data |
| `PX-QPE-001` Quality/Patient Experience report | Authorized non-doctor daily/monthly case/service-recovery measures and structured reasons | QPE non-doctor scope; no doctor detail; export/print only if explicitly granted; no phone |
| `PX-XLSX-001` Excel export | Stable sheet names, data dictionary/filters sheet, typed values, frozen headers where useful, no formulas from user data, locale-aware display with machine-safe raw dates where approved | `response.export` or `report.export`; large step-up; scope-filtered; formula-injection neutralization; phone absent |
| `PX-PDF-001` PDF export | Same header/footer/scope/filter/snapshot contract; tagged/accessible goal where tool supports; embedded fonts/glyphs for TR/AR/EN; safe rendering | `report.export/print`; bounded safe renderer; phone absent; artifact classified to highest included data |
| `PX-GEN-001` Generated-report page | Run/snapshot ID, definition/version, requester/purpose, period/scope/filters, requested/generated timestamps, status, formats, expiry/access state, safe failure | `report.read` and applicable artifact permission; reauthorize current/original scope; no public Blob link |

## Header and footer contract

- **Header:** approved logo area (optional until asset approval), hospital/platform name, report title, locale, confidentiality marking.
- **Context block:** generated timestamp with zone, report period and cutoff, applied filters, authorized scope, department/unit/floor/location context when permitted, report definition/snapshot identifier.
- **Footer:** confidentiality label, page `n of total`, report/snapshot safe identifier, generation date. No patient detail or sensitive identifier.
- **RTL:** Arabic header, page flow, tables and chart alternatives follow RTL while case numbers/timestamps and other LTR tokens use bidi isolation.
- **Empty data:** produce a clearly labeled authorized “No data for this period and filters” result only when an artifact is useful; never infer hidden/out-of-scope data. Do not generate misleading zero charts.

## Chart and table presentation

Every chart includes title, metric definition label, period, scope, legend and a tabular/text alternative. Series use labels/patterns in addition to color. `null` is “Not available,” not zero. Tables repeat headers across pages and do not split a row when avoidable. Applied filters/scope remain visible on every export format.

## Safe filenames

Use bounded ASCII-safe or approved Unicode filenames built from report type, non-sensitive period and opaque artifact reference, for example `daily-report_2026-08-01_<opaque>.pdf`. Never include patient names, phone, comments, department names when those reveal internal scope, case notes, tokens or full QR codes. The downloaded filename does not authorize the content.

## Phone exclusion conditions

Phone data is always excluded from:

1. every report, snapshot, dashboard export, Excel file, PDF, email and generated artifact;
2. all bulk/list exports and all scheduled/Worker outputs;
3. individual response and case print views, even for a user who can decrypt interactively;
4. management, CMO and QPE outputs;
5. any output when consent is absent/withdrawn, permission/scope/step-up is missing, or artifact access is asynchronous;
6. filenames, metadata, audit events, logs, chart labels, formulas and QR/public URLs; and
7. masked and encrypted/ciphertext forms as well as plaintext, unless a later explicit privacy/owner decision creates a narrowly governed non-standard workflow. No such workflow exists in Version 1.

Interactive decryption is temporary, non-cacheable and not an export source.

## Security and lifecycle

- Spreadsheet cells beginning with formula-control characters or other risky forms are emitted as inert text using an approved neutralization method; no patient text becomes a formula.
- PDF generation uses bounded templates/libraries, contextual encoding, no shell interpolation/arbitrary URL and resource/time limits.
- Artifact storage is private, classified, hashed and not READY until finalization succeeds. Access is reauthorized and audited.
- Exact thresholds, expiry, watermark, download limits, retention and regeneration remain DEC-020/021/030; no placeholder value is approved here.

## Traceability and planned tests

Requirements: `FR-REPORT-005`, `FR-REPORT-008`-`011`, `SEC-AUTH-004`-`010`, `SEC-DATA-007`-`013`, `SEC-AUDIT-001`-`006`, `NFR-ACCESS-003`. Workflows: WF-REPORT-006..012, WF-AUTH-011..013, WF-DATA-001..010. Threats: TH-TMP-010..012, TH-ID-003..005/007, TH-EOP-006/008/009. Planned evidence: `ST-EXPORT-001`-`003`, `ST-REPORT-001`, `ST-PHONE-001`, `AX-012/014`, artifact reauthorization, formula corpus, PDF injection/resource tests and phone-absence scans.
