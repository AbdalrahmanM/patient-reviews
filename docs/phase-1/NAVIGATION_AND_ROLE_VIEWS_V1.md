# Navigation and Role Views - Version 1

## Non-negotiable authorization statement

Hidden navigation is not authorization. Every protected page, list, detail, aggregate, print/export operation and mutation requires backend enforcement of permission, active assignment, authorized scope, independent doctor-data eligibility where applicable, step-up where applicable, and no explicit deny. Users must not see department names, counts, search suggestions or filter values outside authorized scope. Quality/Patient Experience and Department Manager users must not see doctor-evaluation details.

## Navigation models

| Context | Model | Behavior |
| --- | --- | --- |
| Desktop staff | Persistent collapsible sidebar + top bar + page header/breadcrumbs | Sidebar groups Overview, Responses, Cases, Reports and role-authorized Admin. Collapse preserves icons with accessible names; content width reflows. |
| Tablet staff | Collapsed rail in landscape; modal-free off-canvas drawer in portrait | Drawer traps focus while open, closes on selection/Escape, returns focus to trigger. |
| Mobile staff | Top app bar and off-canvas menu; no bottom bar assumed | Operational tables become cards; filters/actions use labeled drawers. Complex admin work may show “use larger screen” guidance only when the task remains accessible, never an authorization message. |
| Public patient | Linear in-page path with language control, survey content, conditional sections and submit | Browser back preserves safe answers during a valid session; no staff navigation, internal context or account controls. |

## Shared navigation elements

- **Sidebar:** contains only page families supported by the current effective policy projection; stale items may disappear after refresh, but direct requests are still backend checked.
- **Top bar:** menu trigger, scoped product title, notification entry, profile/session menu; no out-of-scope department identity.
- **Breadcrumbs:** use authorized labels and omit inaccessible ancestors. They are navigation aids, not scope proof.
- **Notification center:** shows authorized in-app indicators and report delivery state; opening an item reauthorizes the target.
- **Profile/session menu:** shows display name, effective role labels, authorized scope summary, session warning/sign-out; no tokens or immutable Entra identifiers.
- **Department selector:** options are server-filtered before return. Single-scope users see a non-interactive label; multi-scope users see only permitted departments.
- **Date filter:** defaults are documented per view, explicit in the page header and retained during navigation as safe query state.
- **Report-period selector:** uses Europe/Istanbul daily/monthly calendar semantics and displays the exact period/cutoff.
- **Global search:** Version 1 search is limited to authorized case numbers and safe staff-page destinations. Patient free text, phone, audit payloads, full QR codes and out-of-scope names are not globally searchable.
- **Filter persistence:** in-memory/session-local, per user and page; clear on sign-out, permission/scope change or unsafe version change. URLs may include only non-sensitive allowlisted filter values.
- **Saved filters:** not a Version 1 persistence feature. Browser bookmarks must not contain sensitive values or internal context beyond approved safe filters.

## Role-navigation matrix

| Navigation group | SA | GM | CMO | DM | QPE | Conditions |
| --- | --- | --- | --- | --- | --- | --- |
| Overview | Yes | Yes | Yes | Yes | Yes | Returned cards/counts are scope-filtered. |
| Notifications | Yes | Yes | Yes | Yes | Yes | Referenced object is reauthorized on open. |
| Responses | Yes | Yes | Doctor summaries only where eligible | Assigned non-doctor responses | No general response navigation by default | `response.read`; doctor details additionally require `doctor_response.read` and eligibility. |
| Cases | Yes | Read | Doctor-related authorized scope | Assigned scope | Authorized non-doctor scope | Commands appear only for granted permission; backend rechecks. |
| Reports | Yes | Global read/export/print | Medical/doctor scoped read/export/print | Department breakdown/print and response export where granted | Authorized non-doctor daily/monthly read | Exact permissions in RBAC matrix. |
| Doctor-service | Yes | Yes | Yes, medical scope | No | No | Never contains named-physician evaluation. |
| Organization | Manage | Read | Scoped read | Assigned read | No | No out-of-scope names/counts. |
| Surveys | Manage | No | No | No | No | Super-Admin-only in Version 1. |
| QR sources | Manage | No | No | No | No | Super-Admin-only. |
| Users and access | Manage | No | No | No | No | Sensitive changes require step-up. |
| Audit | Read | No | No | No | No | `audit.read` Global; access audited. |
| Settings | Manage | No | No | No | No | Retention changes require step-up and approved policy. |

## Permission and scope behavior

- A missing command is a convenience, not proof of denial. A stale visible command can still be denied.
- A forbidden route shows a generic staff forbidden page without naming missing assignments, denies, other departments or object existence.
- Doctor-evaluation navigation appears only when `doctor_response.read`, current scope and doctor eligibility are all present. QPE never sees doctor detail through case/report links.
- Cross-department deep links, breadcrumbs, selectors, counts, charts and exports are denied before data selection.
- Scope change clears incompatible filters, selections, cached counts and open record projections.

## Navigation continuity and interruptions

| Situation | Required behavior |
| --- | --- |
| Back navigation | Return to prior authorized list with safe filters/scroll; revalidate stale data. Public back preserves responses while session is valid. |
| Unsaved changes | Inline persistent banner plus leave confirmation; identify affected draft/task without sensitive content. Do not use repeated modal warnings. |
| Session expiry warning | Accessible non-modal countdown/notice when policy supplies one; save only non-sensitive draft state permitted by policy. Expiry redirects to sign-in and retains a safe return target. |
| Session expired | Clear sensitive view state/caches; show `AUTHENTICATION_REQUIRED`; never display prior phone plaintext. |
| Step-up required | Open trusted reauthentication interruption, preserve a safe operation intent, perform no mutation, then return to the exact authorized page/dialog after success. Reevaluate policy and object version before effect. Cancel returns without change. |
| Version/concurrent conflict | Keep user input locally where safe, show current authorized record, explain refresh/reapply, and never silently overwrite. |
| Revoked/disabled access | Immediately remove protected content, clear cached scope and route to safe forbidden/sign-in state. |

## Planned validation

Role-route E2E covers all five canonical roles, multiple assignments, explicit deny, expiry/revocation, cross-department deep links, doctor eligibility, QPE redaction, notification reauthorization, filter leakage, step-up return, session expiry and keyboard drawer/focus behavior. API denial tests remain authoritative.
