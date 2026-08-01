# Information Architecture - Version 1

## Boundary rules

The product contains one public patient area and one authenticated staff dashboard. Navigation labels do not grant access. Every staff page, query, aggregate and command is resolved through backend permission, active assignment, scope, doctor-data eligibility where applicable, and explicit-deny policy. Unauthorized users do not receive out-of-scope department names, counts, filters or existence hints.

## Public-area sitemap

```mermaid
flowchart TD
  QR["Opaque QR entry"] --> RES["QR resolution / loading"]
  RES -->|valid| LANG["Language: Turkish / Arabic / English"]
  RES -->|invalid, expired, rotated, inactive| UNAV["Generic unavailable"]
  LANG --> INTRO["Survey introduction + short privacy notice"]
  INTRO --> LEGAL["Versioned legal/privacy notice"]
  INTRO --> Q["Six rating questions"]
  Q -->|any rating <= 3| LOW["Structured reason + mandatory explanation"]
  Q --> CONTACT["Optional contact request"]
  LOW --> CONTACT
  CONTACT -->|selected| PHONE["Phone input + validation"]
  CONTACT --> SUBMIT["Review/submit state"]
  PHONE --> SUBMIT
  SUBMIT -->|suspicious only| CAP["Accessible CAPTCHA"]
  SUBMIT --> OK["Localized success"]
  SUBMIT --> RETRY["Recoverable failure / retry"]
  SUBMIT --> TERM["Unavailable version / expired session / conflict"]
  RETRY --> OK
```

### Public hierarchy and ownership

| Area | Content/states | Owner / API boundary |
| --- | --- | --- |
| QR resolution | Loading; valid resolution; generic invalid/unavailable; rotated/deactivated indistinguishable | PublicSurvey/QRSources; `ResolvePublicQR` |
| Locale | Explicit TR/AR/EN choice; LTR/RTL direction; no automatic detection | PublicSurvey; `CreateAnonymousSurveySession` |
| Introduction/privacy | Survey purpose; short notice; link to versioned legal/privacy notice; no internal context | SurveyPublication/Privacy managed content; `GetPublishedSurveyPresentation` |
| Survey | Rating questions; compact groups; selected/changed values; exact immutable version | SurveyPublication/PublicSurvey |
| Low-rating branch | Versioned structured reason including Other; mandatory free text; 4 words, 20 normalized characters, maximum 1000; localized errors | Responses; `SubmitSurveyResponse` |
| Contact branch | Unchecked optional request; approved purpose; phone only after request; format validation | ContactRequests/Responses |
| Abuse branch | Rate-limit/retry; CAPTCHA only for suspicious activity; provider unavailable and accessible alternative | AbusePrevention |
| Completion | Submitting; success; recoverable/unrecoverable failure; duplicate successful retry; idempotency conflict; anonymous session expired; version unavailable | Responses/PublicSurvey; `SubmitSurveyResponse`, `GetLocalizedCompletion` |

## Staff-area sitemap

```mermaid
flowchart TD
  SIGNIN["Microsoft Entra sign-in"] --> STATE["Access pending / forbidden / disabled / session expired"]
  STATE --> HOME["Shared dashboard overview"]
  HOME --> NOTIF["Notifications"]
  HOME --> RESP["Survey responses -> response detail"]
  HOME --> CASES["FollowUpCases -> case detail / timeline"]
  HOME --> REPORTS["Reports -> daily / monthly / generated artifacts"]
  HOME --> EXPORTS["Authorized exports / print"]
  HOME --> PROFILE["Profile / scope / session / sign out"]
  CASES --> STEPUP["Step-up authentication when required"]
  EXPORTS --> STEPUP
  STEPUP --> RETURN["Return to interrupted authorized task"]
```

General staff states include loading, empty, no results, stale data, partial data, recoverable failure, forbidden, authentication required, session expired, version conflict and step-up required. Search and filter vocabularies are derived only from authorized scope.

## Super Admin sitemap

```mermaid
flowchart LR
  A["Admin"] --> ORG["Organization"]
  ORG --> DEP["Departments / detail"]
  ORG --> UFL["Units / floors / locations"]
  A --> SURV["Survey templates"]
  SURV --> DRAFT["Detail / draft editor / questions / ratings / structured reasons"]
  DRAFT --> LOC["TR / AR / EN translations / preview / readiness"]
  LOC --> PUB["Publish / withdraw / version history"]
  A --> QR["QR sources / detail / assignment history / relink / deactivate / rotate"]
  A --> IAM["Users / roles / permissions / scopes / deny / temporary assignment"]
  A --> AUD["Audit events / detail"]
  A --> SET["System settings"]
```

Admin information is global but sensitive commands retain their granular permission, version, confirmation, step-up and audit rules. Survey publication never mutates a published version. QR lifecycle changes are prospective.

## Role-to-page matrix

Legend: **R** read, **M** manage, **S** scoped read/manage as separately permitted, **D** doctor-detail eligible scope required, **-** no page/data access by default. Default-denied commands may remain unavailable even when a page is readable.

| Page family | SUPER_ADMIN | GENERAL_MANAGER | CHIEF_MEDICAL_OFFICER | DEPARTMENT_MANAGER | QUALITY_PATIENT_EXPERIENCE |
| --- | --- | --- | --- | --- | --- |
| Dashboard / notifications / profile | R | R | S | S | S |
| Organization structure | M | R | S | S | - |
| Survey responses, non-doctor | R | R | - unless separately authorized | S | - except case-origin summary allowed by policy |
| Doctor response detail | R/D | R/D | S/D | - | - |
| FollowUpCases | R plus explicit commands | R | S/D | S plus notes; other commands explicit | S non-doctor plus approved status/notes |
| Reports / KPIs | R/export/print | R/export/print | S/D export/print | Department breakdown/print; response export per grant | S non-doctor daily/monthly read; no default report export |
| Generated reports | R | R | S/D | S where generated for scope | S non-doctor |
| Organization management | M | - | - | - | - |
| Survey/template/version management | M | - | - | - | - |
| QR-source management | M | - | - | - | - |
| Users/roles/permissions/scopes | M | - | - | - | - |
| Audit events | R | - | - | - | - |
| System/retention settings | M | - | - | - | - |

## Content ownership matrix

| Content/pattern | Authoritative owner | Presentation consumers | Invariants |
| --- | --- | --- | --- |
| Organization labels/context | Organization | Staff filters/details/reports; patient never sees internal context | Scope-filter before return; historical context governed by DQ-002 |
| Survey questions/messages/translations | Surveys/SurveyPublication | Public patient; Super Admin preview | Managed TR/AR/EN; published immutable; DEC-031 production gate |
| QR availability and assignment | QRSources | Public resolution; Admin inventory | Generic public error; effective-dated prospective lifecycle |
| Responses/answers | Responses | Authorized staff/reporting | Exact survey version/context; doctor detail separately eligible |
| Contact/phone | ContactRequests | Authorized case workspace only | Optional consent; masked default; decrypt by explicit grant+scope+step-up+audit |
| FollowUpCase/timeline | Cases | Authorized case roles | One per qualifying response; separate from complaint; append-only activity |
| KPIs/reports/snapshots | Reports | Authorized dashboards/exports | Metric dictionary; scope before aggregation; snapshot identity visible |
| Notifications/delivery status | Notifications | Authorized recipients | No patient detail in email; partial delivery visible safely |
| Audit events | Audit | Super Admin with `audit.read` Global | Safe envelope; append-only; access audited |
| UX copy/status text | Managed content owners by domain | Web presentation | Localized, privacy-safe, accessible; no hard-coded patient messages |

## Global content rules

- Staff detail pages always identify whether the record is a Survey response, FollowUpCase, or complaint classification.
- Department, unit, floor, location and QR-source context is shown only inside authorized staff scope and never in public URLs.
- Filters, counts, autocomplete suggestions and empty-state wording must not disclose out-of-scope entities.
- `QUALITY_PATIENT_EXPERIENCE` and `DEPARTMENT_MANAGER` never receive doctor-evaluation details. Named-physician evaluation is absent.
- CSV export is not a Version 1 output under `API_BOUNDARIES_V1.md`; its IA entry is an explicitly unavailable format, not a hidden implementation.
