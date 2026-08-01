# Identity and Session Security - Version 1

## Scope and authority

Production staff authentication uses Microsoft Entra ID; the platform stores no staff password. Tenant ID plus immutable Entra object ID is the external key, while internal assignments remain the authorization source of truth. Exact Conditional Access, MFA frequency, session durations, idle/absolute timeouts, privileged activation, break-glass, and concurrent-session limits remain `[DECISION REQUIRED: DEC-017]`.

## Identity lifecycle

| State/action | Logical rule | Audit/security behavior |
| --- | --- | --- |
| First sign-in | Validate issuer/signature/audience/nonce and configured tenant before resolving tenant+object ID | Safe sign-in outcome; never log token/claims body |
| JIT link/provision | Unique configured tenant+immutable object ID maps to exactly one InternalUser; mutable email/display name are profile data only | User and identity link plus AE commit atomically; concurrent retry yields one user |
| Activation | Internal user must be active before a session or operation is permitted | Activation is explicit and audited |
| Local disablement | Immediately denies new and active-session operations | Revoke/invalidate local sessions and authorization projection; audit attempts |
| External deprovisioning | Entra denial prevents new authentication; local status remains authoritative for application access | Reconciliation/operational policy remains DEC-017/029 |
| Reactivation | Explicit authorized local action after identity validation; prior assignments do not silently reactivate if expired/revoked | Step-up where authorization changes; audited |

## Exact authorization evaluation order

For every protected command, query, list, detail, aggregate, export, print view, and Worker action executed for a user, the backend SHALL:

1. Validate the external identity and token issuer.
2. Validate the configured tenant.
3. Resolve tenant ID and immutable object ID.
4. Resolve the active internal user.
5. Reject locally disabled users.
6. Load active, non-expired assignments.
7. Apply explicit-deny precedence.
8. Confirm the required permission.
9. Intersect the requested resource with authorized data scope.
10. Enforce doctor-data eligibility when applicable.
11. Enforce step-up authentication when applicable.
12. Emit success or denial audit evidence using safe metadata.
13. Permit or reject the operation.

Steps 7-11 are conjunctive; a later grant cannot override an applicable deny. Object existence and content are not resolved outside an authorization-safe scoped query.

## Assignment model

- A user may hold multiple role/scope assignments. Only active half-open effective intervals participate.
- Grants combine inside their typed scopes; floors/locations never broaden department access.
- Explicit deny is permission- and scope-aware and overrides all matching grants.
- Doctor-data eligibility is a separate effective condition in addition to `doctor_response.read` and medical scope.
- Revocation, expiry, deny, eligibility removal, or local disablement invalidates policy projections immediately at the logical layer.
- Authorization caches may contain only derived decisions/projections, never be the sole authority for revocation-sensitive actions. They require event-driven invalidation, bounded lifetime, subject policy version, and authoritative recheck for sensitive mutations.

## Session-state model

```mermaid
stateDiagram-v2
  [*] --> NONE
  NONE --> ACTIVE: validated Entra identity + active internal user
  ACTIVE --> STEP_UP_REQUIRED: sensitive action lacks strength
  STEP_UP_REQUIRED --> ACTIVE: fresh approved authentication strength
  ACTIVE --> STALE: identity/policy/session renewal required
  STALE --> ACTIVE: successful revalidation
  ACTIVE --> REVOKED: sign-out, disablement, privilege/security event
  STALE --> REVOKED: failed revalidation
  REVOKED --> [*]
```

Session creation rotates any pre-authentication identifier to prevent fixation. Renewal revalidates the Entra/session trust and active internal user; it must not extend beyond the open DEC-017 limits. A stale session cannot perform protected operations. Concurrent sessions are permitted only under the future approved limit; every session is individually revocable and a high-risk trigger may revoke all sessions.

## Cookie, browser, and CSRF properties

- Session cookies are `Secure`, `HttpOnly`, host/path scoped as narrowly as deployment permits, and use an approved `SameSite` policy compatible with Entra redirects.
- Authentication/session/idempotency tokens never appear in URLs, client diagnostics, logs, telemetry, audit, or local storage.
- State-changing cookie-authenticated requests require a CSRF defense bound to the session and validated server-side. SameSite is defense in depth, not the sole CSRF control.
- Session-bearing responses are non-cacheable; logout expires the browser cookie and revokes server-side state.
- CSP, contextual output encoding, dependency controls, and XSS tests protect the HttpOnly session from action-by-injection.

## Step-up and authentication strength

Permission changes, Super-Admin grants, large exports, phone decryption, retention changes, and major department deletion/deactivation require step-up. The session records only a governed authentication-strength category and safe occurrence time/reference—never raw Entra tokens or MFA details. A sensitive operation rechecks the required strength immediately before effect; failed/expired strength produces `STEP_UP_AUTHENTICATION_REQUIRED` and no business mutation.

## Revocation triggers

- Explicit sign-out; local disablement; assignment/permission/deny/eligibility change affecting access; identity-link compromise; lost device; suspected session theft; privileged-role removal; security incident; production policy trigger approved under DEC-017.
- Privilege reduction takes effect before the next protected effect. Long-running export/report jobs reauthorize before data selection and again before artifact access.
- Privilege increase never upgrades an existing request implicitly; a new policy evaluation and required step-up are performed.

## Safe errors and audit

Public routes never expose identity behavior. Staff failures use `AUTHENTICATION_REQUIRED`, `STEP_UP_AUTHENTICATION_REQUIRED`, `FORBIDDEN`, or `DATA_SCOPE_FORBIDDEN` without revealing assignments, denies, other tenants, or object existence. Audit metadata contains actor internal ID when resolved, action, safe target/scope ID, outcome/reason, authentication strength, request/correlation IDs; no tokens, session IDs, email, or sensitive business content.

## Non-production separation

Development and Staging use separate Entra registrations, redirect origins, databases, keys, cookies/domains, and approved test accounts. Production tokens, sessions, assignments, or patient data must never be copied. Synthetic authorization fixtures must be visibly non-production.

## Planned verification

Issuer/audience/nonce/tenant negative contracts; concurrent JIT; disabled-user active-session denial; assignment union/property tests; deny precedence; expiry boundaries; immediate revocation/cache invalidation; cross-scope/doctor eligibility; fixation/theft/renewal/logout; cookie/header/CSRF; step-up/no-effect-before-strength; lost-device all-session revocation; environment isolation. Threats: TH-SPF-001..004, TH-EOP-001..009, TH-ID-002/004/009.
