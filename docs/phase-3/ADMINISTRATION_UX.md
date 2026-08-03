# Phase 3C2 Administration UX

## Source requirement

Phase 3C2 exposes the approved Phase 3C1 identity-administration API through the shared localized staff application. Backend authentication, permission, global scope, explicit deny, doctor eligibility, step-up, CSRF, concurrency, and last-`SUPER_ADMIN` policy remain authoritative.

## Implemented experience

- `/[locale]/staff/admin` provides the protected administration shell and overview.
- `/[locale]/staff/admin/users` provides bounded status filtering, keyset pagination, safe short references, and locale-preserving detail links.
- `/[locale]/staff/admin/users/[userReference]` provides lifecycle, external identity, assignment/scope/period, deny, doctor eligibility, effective-access, and administrative-session sections.
- `/[locale]/staff/admin/authorization/catalog` renders canonical roles, permissions, mappings, scopes, reason codes, and mutation step-up policy as read-only structures.
- `/[locale]/staff/admin/sessions` routes administrators to user-scoped session controls without enabling unbounded or identity-revealing lookup.
- `/[locale]/staff/security/sessions` provides ownership-safe self-service session listing and revocation.

The browser renders only API-governed fields. A user is labelled generically with a shortened administration reference because no governed display name or email exists in the approved contract. The full opaque reference is used only as the validated route/API reference and is not presented as a person name.

## Mutation safety

Every security mutation uses a confirmation dialog, an allowlisted reason, fresh CSRF, and the API-supplied concurrency version where the contract defines one. Success is announced only after the server responds, followed by an authoritative refresh. Unsafe requests are never automatically retried. Assignment and deny inputs use only catalog options and validated UUID references; direct permission assignment is not exposed.

Canonical role-permission mutation, bulk administration, local authentication, role selection, development bypass, and break-glass behavior are absent.
