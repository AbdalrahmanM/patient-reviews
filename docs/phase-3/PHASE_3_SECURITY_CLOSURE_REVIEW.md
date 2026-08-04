# Phase 3 Security Closure Review

## Controls confirmed

Authentication is Microsoft Entra OIDC with tenant/issuer/audience/signature/nonce/PKCE validation and immutable tenant/object linkage. JIT creates no assignment. Browser sessions are opaque, server-side, hashed, rotated, idle/absolute bounded, CSRF-protected, and revalidated against active user/identity and freshness markers. Step-up is provider-verified, session/user/identity-bound, time-limited, and cannot be asserted by client input.

Authorization is backend default-deny with centralized permission, same-assignment scope, explicit-deny precedence, independent doctor eligibility, and minimum-strength evaluation. Administrative writes require global scope, current permission, step-up, CSRF, allowlisted DTOs/reasons, and concurrency preconditions. Last-`SUPER_ADMIN` checks, mutation, freshness, audit, and outbox evidence remain transactional.

The Phase 3C2 client parses allowlisted response shapes, drops unused session fields, displays shortened opaque references, uses no database types, stores no token or mutation body in Web Storage, does not inspect cookies, never supplies actor/role/strength, never automatically retries unsafe mutations, and exposes no canonical RBAC mutation control. The session-status response no longer returns a database internal-user identifier.

## Residual production gates

DEC-017 and related production decisions remain open: production tenant/registration/secret readiness, Conditional Access/authentication-context policy, final session/MFA/cookie/concurrency settings, approved break-glass design, and provider-wide revocation. DEC-031 retains final native translation, RTL, accessibility, and print approval. These do not weaken the implemented logical controls but block production approval.
