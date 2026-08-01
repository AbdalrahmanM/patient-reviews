# Super Admin Wireframes - Version 1

## Scope and inherited contract

These screens belong to the one shared staff dashboard. Authorized role is `SUPER_ADMIN`; each screen still requires the stated granular backend permission, Global scope, active assignment, no explicit deny, and step-up where required. Global administration does not implicitly grant phone decryption or default-denied case commands.

Every catalog row defines purpose; authorization; components/actions; sensitive/audit behavior; loading/empty/error/forbidden behavior; responsive behavior; API/workflow/threat trace; and planned test. All mutations use server validation, idempotency where required and version preconditions.

## Administration flow

```mermaid
flowchart TD
  DASH["AD-DASH-001"] --> ORG["Organization AD-ORG-001..003"]
  DASH --> SURV["Surveys AD-SURVEY-001..006"]
  DASH --> QR["QR sources AD-QR-001..003"]
  DASH --> USER["Users/access AD-USER-001..002 / AD-ROLE-001"]
  DASH --> AUD["Audit AD-AUDIT-001..002"]
  DASH --> SET["Settings AD-SET-001"]
  SURV --> PUB["Readiness -> confirm -> publish"]
  QR --> LIFE["Assign / relink / deactivate / rotate"]
  USER --> STEP["Step-up before authorization changes"]
```

## Screen catalog

| Screen ID | Purpose; permission/scope | Key components and actions | Sensitive/audit behavior | States and responsive behavior | API / workflow / threat / planned tests |
| --- | --- | --- | --- | --- | --- |
| `AD-DASH-001` | Global system overview; relevant read permissions, Global | KPI/status cards, recent admin work, scoped alerts; open organization/survey/QR/user/audit areas | Counts are confidential; cards link to reauthorized pages | Skeleton, empty setup, partial-data and retry; cards stack mobile/tablet | `GetApprovedKPIs`, list operations; WF-AUTH-007..015; TH-ID-004; role/scope/partial-data E2E |
| `AD-ORG-001` | Organization overview, department list and empty organization; `department.read`, Global | Search/filter, department status, units/floors/locations summary; Create department when `department.manage` | No public/internal ID display; create audited | Empty offers authorized create; load/failure/forbidden; table -> cards | `ListOrganizationStructure`, `CreateDepartment`; WF-ADMIN-013/017; TH-EOP-001, TH-ID-002; list/create/scope tests |
| `AD-ORG-002` | Department detail, create/edit and major deactivation; `department.manage`, Global; step-up for major deactivation | Labeled form, child context, save, deactivate; destructive consequence and expected version | Structure changes and outcome audited; no patient counts in confirmation | Validation, version conflict, stale, forbidden, destructive confirmation; full-page form on mobile | `CreateDepartment`, `UpdateDepartment`; WF-AUTH-013; TH-TMP-003, TH-EOP-001; validation/step-up/conflict tests |
| `AD-ORG-003` | Unit, floor and location management; `department.manage`, Global | Related lists/forms; explicit department/unit/floor relationships; add/edit/deactivate | Prevent floor/location scope broadening; audit all mutations | Empty per entity, referential error, stale/conflict; tablet split, mobile stacked | `ManageUnitFloorLocation`; WF-ADMIN-013/014/017; TH-TMP-003; relationship/snapshot tests |
| `AD-SURVEY-001` | Survey-template list, create, detail and initial draft; `survey.read/create`, Global | Category/status/version filters; create template; detail with draft/published summary | Draft internal; published content integrity-controlled; create audited | Empty list, initial-draft success/failure, duplicate/conflict; cards mobile | `ListSurveyTemplates`, `CreateSurveyTemplate`; WF-ADMIN-001/002; TH-TMP-005; one-draft/concurrency E2E |
| `AD-SURVEY-002` | Draft editor, ordering, rating/text questions, rating rules and structured dissatisfaction choices; `survey.edit_draft`, Global | Question outline, reorder controls, add rating/text/single-choice, <=3 rule, 4-word/20-char/1000 defaults, one Other | Never edits published content; changes audited; safe preview data only | Validation, unsaved, stale/version conflict, forbidden; drawer for question properties, no drag-only control | `EditSurveyDraft`; WF-ADMIN-003/004; TH-TMP-005/006; keyboard reorder, rule and immutability tests |
| `AD-SURVEY-003` | Turkish, Arabic and English translation management; `survey.translation.manage`, Global | Locale tabs/side-by-side status, all patient copy/messages/options, Arabic direction preview | Managed content; no hard-coded patient error; edits audited | Missing field list, expansion/RTL issues, unsaved/conflict; locales stack on narrow screens | `ManageSurveyTranslations`; WF-ADMIN-005; TH-TMP-005/006; completeness, XSS, RTL accessibility tests |
| `AD-SURVEY-004` | Missing-translation state, preview and publication readiness; `survey.read`, Global | Preview locale/device/direction, draft watermark, readiness checklist for schema/order/TR/AR/EN/content hash | Preview is non-public; readiness does not falsely close DEC-031 | Readiness pass/fail, detailed actionable errors, loading; mobile preview frame does not constrain accessibility | `PreviewSurveyDraft`, readiness computation; WF-ADMIN-006/007; TH-TMP-005, TH-ID-005; validation/native-language gate tests |
| `AD-SURVEY-005` | Publish confirmation, success, readiness failure and conflict; `survey.publish`, Global | Summary of version/content hash/changes, optional publication note, confirm/cancel; success link | Publication record, audit and outbox atomic; published version immutable | Cannot confirm on failure; version conflict refresh; submitting and success states; dialog only for short confirmation | `PublishSurveyVersion`; WF-ADMIN-007/008; TH-REP-001, TH-TMP-005; atomicity/readiness/idempotency tests |
| `AD-SURVEY-006` | Version history, new draft from published, withdraw confirmation/success; `survey.read/publish`, Global | Immutable version timeline, compare safe metadata, clone to draft, prospective withdraw with reason | Never reactivate/mutate old version; every lifecycle action audited | No draft conflict, withdrawn, stale/version conflict; history becomes cards/timeline mobile | `WithdrawSurveyVersion`, publish/clone contract; WF-ADMIN-009..011; TH-TMP-005; history/rollback/withdraw race tests |
| `AD-QR-001` | QR-source list, create and empty state; `qr_source.read/manage`, Global | Status/assignment filters, non-sensitive label, create source and server-generated code workflow | Full codes minimized and never logged; lifecycle audited | Empty, collision-safe retry, loading/failure/forbidden; card list mobile | `ListQRSources`, `CreateOrActivateQRSource`; WF-ADMIN-012/013; TH-ABUSE-002; entropy-gated lifecycle tests |
| `AD-QR-002` | QR detail, explicit assignment and effective-dated history; `qr_source.read/manage`, Global | Current safe status, template, department/unit/floor/location, interval timeline, printable unavailable-message preview | Internal context staff-only; response history immutable; audit links safe | No assignment, invalid relationship/overlap, stale conflict; timeline stacks mobile | create/activate/list contracts; WF-ADMIN-013/017; TH-TMP-003, TH-ID-006; interval/history/privacy tests |
| `AD-QR-003` | Relink, deactivate and rotate; `qr_source.manage`, Global | Consequence summary, new context/effective time, governed reason, rotation trigger, old-code unavailable preview | Prospective only; old code never shown in logs; audit/outbox atomic | Destructive confirmation, material-move rotation requirement, conflict, success; full-page on mobile | `RelinkQRSource`, `DeactivateQRSource`, `RotateQRSourceCode`; WF-ADMIN-014..016; TH-TMP-003/004; race/rotation/generic-error tests |
| `AD-USER-001` | User list/detail, local disable/reactivation; `user.read/manage`, Global; step-up when authorization changes | Search by approved staff metadata, active/disabled state, Entra link status, assignments summary, disable/reactivate | No tokens/session IDs; identity lifecycle audited; disable immediate | Empty/pending JIT/disabled/stale/conflict/forbidden; cards mobile | `ListUsersAndAssignments`, `ManageUserLifecycle`; WF-AUTH-003/005/010; TH-EOP-004; JIT/disable active-session tests |
| `AD-USER-002` | Role/scope assignments, explicit deny, temporary assignment and expiry; `permission.assign`, Global, step-up | Multiple assignment timeline, typed scopes, effective/expiry, deny and doctor eligibility separate, grant/revoke | RESTRICTED; every change audited; no mutable claims used | Invalid interval/scope, conflict, expired, step-up cancelled; complex editor full page | `ManageUserAssignment`; WF-AUTH-007..013/015; TH-EOP-001..008; exhaustive policy/property tests |
| `AD-ROLE-001` | Roles and permission view/manage; `role.manage`, Global, step-up | Canonical roles, stable permissions, defaults, diff before save; no broad “all” shortcut | Sensitive configuration; audit; protect canonical semantics | Read-only permission view, validation/conflict/forbidden; matrix scroll only within staff region plus accessible list | `ManageRole`; WF-AUTH-007/013; TH-EOP-001..003; default-deny/step-up tests |
| `AD-AUDIT-001` | Audit-event list and filters; `audit.read`, Global | Date/action/actor type/outcome/target filters, pagination, export only when governed | Safe envelope only; audit access itself audited; no comments/phone/tokens | Loading, empty/no results, unavailable, forbidden; columns collapse to labeled rows mobile | `ReadAuditEvents`; WF-AUDIT-001/008..010; TH-TMP-007, TH-PRIV-004; payload/access tests |
| `AD-AUDIT-002` | Audit-event detail; `audit.read`, Global | Stable action, actor safe ID, target/scope safe IDs, outcome, correlation, authentication strength, allowlisted metadata | No sensitive business payload; no arbitrary JSON display | Not found after authorized lookup, malformed-safe metadata, forbidden; definition list mobile | `ReadAuditEvents`; WF-AUDIT-008/010; TH-ID-001/010; prohibited-field tests |
| `AD-SET-001` | System settings; `system_settings.manage`; retention uses separate permission + step-up | Versioned non-secret settings, source/status, change diff; unresolved production values remain unset | Never store/display secrets; settings/retention changes audited | Missing approval, validation, stale conflict, step-up, forbidden; grouped form mobile | settings application contract; WF-AUTH-013, WF-AUDIT-001; TH-SUP-003; unset-value/secret/step-up tests |
| `AD-STATE-001` | Reusable admin loading, empty, failure, forbidden, stale, version-conflict and destructive states | Skeleton/status, authorized retry, refresh/reapply, safe correlation, leave warning | No scope/existence leak; denied attempts audited | Used by every admin screen; focus/live-region and mobile layout rules from state catalog | canonical API errors; FS-014..017/023..026/037..040; TH-ID-002; fault/accessibility E2E |

## Low-fidelity layouts

### AD-SURVEY-002 - draft editor

```text
+ Sidebar + Top bar ---------------------------------------------+
| Surveys / Experience survey / Draft v3      [Preview] [Save]  |
| Status: Draft   Unsaved changes                                |
|---------------------------------------------------------------|
| Question outline        | Selected question                    |
| 1 Rating       [up/down]| Type: Rating                          |
| 2 Rating       [up/down]| Required: Yes                         |
| 3 Text         [up/down]| Low-rating trigger: <= 3              |
| + Add question          | Validation / TR-AR-EN content status  |
+---------------------------------------------------------------+
```

### AD-USER-002 - assignment policy

```text
+ User / Assignments --------------------------------------------+
| Effective access summary: [Role] [Scope] [Expiry] [Deny]       |
|---------------------------------------------------------------|
| Assignment: Department Manager                                 |
| Scope: Department [authorized organization picker]             |
| Effective from: ____   Expires: ____                            |
| Explicit deny: [permission + typed scope]                       |
| Doctor eligibility: separate [state / interval]                |
|                         [Cancel] [Review change + step-up]       |
+---------------------------------------------------------------+
```

## Command and content notes

- Destructive confirmation names only the authorized safe object and explains prospective/historical behavior.
- Publication, QR, authorization and audit screens never place sensitive values in URLs.
- Mobile permits review and urgent safe actions; complex matrix/draft work remains fully keyboard accessible and may recommend a larger viewport without blocking access.
- Complaint classification and manual report rerun remain governed by DQ-001/DQ-010 and are not silently added here.
