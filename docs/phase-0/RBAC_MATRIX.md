# RBAC and Data-Scope Matrix

## Status and legend

This is a source-derived draft, not a completed authorization design.

- **Global**: explicitly granted across all departments or evaluations.
- **Scoped**: explicitly limited to assigned data scope.
- **Conditional**: explicitly requires an additional permission.
- **Read only**: explicit read/export capability without structural modification.
- **Denied**: explicitly denied by the source.
- **Not stated**: no grant or denial appears in the source; implementation must not treat this as a grant.

## Capability matrix

| Capability | Super Admin | General Manager | Chief Medical Officer | Department Manager | Quality / Patient Experience |
| --- | --- | --- | --- | --- | --- |
| View departments | Global | Global, read only | Scoped | Scoped | Not stated |
| View general evaluations | Global | Global, read only | Scoped only where authorized | Scoped | Scoped negative cases only |
| View doctor-evaluation details | Global | Global, read only | Scoped | Denied unless policy changes | Denied unless policy changes |
| Compare departments | Not stated | Global, read only | Medical services, scoped | Not stated | Not stated |
| View overall KPIs | Not stated | Global, read only | Not stated | Not stated | Not stated |
| View daily/monthly reports | Export all reports | Global, read only | Not stated | Not stated | Daily report |
| Print/export | Global | Global, read only | Not stated | Scoped | Not stated |
| Create/manage organization structure | Global | Denied by read-only rule | Not stated | Not stated | Not stated |
| Create/edit/publish surveys | Global | Denied by read-only rule | Not stated | Denied for question editing in Version 1 | Not stated |
| Create/deactivate QR sources | Global | Denied by read-only rule | Not stated | Not stated | Not stated |
| Manage users/permissions | Global | Denied by read-only rule | Not stated | Not stated | Not stated |
| Access Audit Logs | Global | Not stated | Not stated | Not stated | Not stated |
| Manage system settings | Global | Denied by read-only rule | Denied | Not stated | Not stated |
| Follow up negative cases | Not stated | View open/closed complaints | Doctor-related, scoped | Scoped | Scoped |
| Add internal notes | Not stated | Not stated | Not stated | Scoped | Scoped |
| Assign a case | Not stated | Not stated | Not stated | Conditional, scoped | Not stated |
| Change follow-up status | Not stated | Not stated | Not stated | Not stated | Scoped |
| Decrypt phone number | Permission required | Permission required | Permission required | Permission required | Permission required |

## Mandatory enforcement rules

1. The backend enforces both RBAC and data-scope/row-level authorization on every protected query and command.
2. Hidden menus, buttons, routes, or filters are not authorization controls.
3. Unauthorized data requests are rejected by the API and logged.
4. Department Managers cannot access unassigned departments.
5. Doctor-evaluation details are limited to Super Admin, General Manager, and Chief Medical Officer under the stated policy.
6. Phone-number decryption is restricted to specific permissions and every decryption is audited.
7. Sensitive operations require re-authentication or step-up MFA as stated in the source.

## Sensitive-operation step-up matrix

| Operation | Step-up required by source | Role grant status |
| --- | --- | --- |
| Change user permissions | Yes | Super Admin |
| Grant Super Admin | Yes | Super Admin |
| Export a large volume of data | Yes | Export-capable roles; threshold [DECISION REQUIRED] |
| Decrypt a phone number | Yes | Permission [DECISION REQUIRED] |
| Change retention settings | Yes | Role [DECISION REQUIRED] |
| Delete or deactivate a major department | Yes | Super Admin; deletion semantics [DECISION REQUIRED] |

## Authorization decisions required

- [DECISION REQUIRED] Approve a canonical permission catalog with stable identifiers.
- [DECISION REQUIRED] Approve the exact scope hierarchy and whether access to a department implies its units, floors, locations, responses, cases, and reports.
- [DECISION REQUIRED] Define multi-role and multi-department behavior, deny precedence, delegated administration, and temporary access.
- [DECISION REQUIRED] Distinguish explicit denial from absence of a grant for every “Not stated” cell.
- [DECISION REQUIRED] Define all case actions by role, including view, assign, note, contact, status transition, close, reopen, and export.
- [DECISION REQUIRED] Define report, export, print, and phone-decryption permissions separately from general view access.
- [DECISION REQUIRED] Define “large volume” for step-up MFA and any asynchronous-export rules.
- [DECISION REQUIRED] Define access-review frequency, revocation timing, and emergency/break-glass access.
