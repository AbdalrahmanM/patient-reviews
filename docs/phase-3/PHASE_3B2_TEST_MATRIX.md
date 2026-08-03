# Phase 3B2 Test Matrix

| Control                                                                      | Deterministic evidence                                               |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Purpose/path allowlist, PKCE and binding                                     | Authentication service and security-package unit tests               |
| Strict assurance, issuer/audience/tenant/signature/nonce/lifetime            | Synthetic OIDC/JWKS tests                                            |
| Account matching, rotation, fixed absolute expiry                            | Authentication service tests                                         |
| Expired elevation downgrade and stale-version denial                         | Authentication service tests                                         |
| Central `DENY_STEP_UP_REQUIRED`, explicit deny, scope and doctor eligibility | Existing Phase 3A policy tests                                       |
| Session/CSRF boundary, safe redirects/listing/revocation                     | Authentication HTTP tests                                            |
| Transaction single use, session binding, elevation and old-hash invalidation | PostgreSQL authentication integration tests                          |
| Authorization/security-stamp mutation atomicity                              | PostgreSQL authorization tests and session-administration unit tests |
| TR/AR/EN and Arabic RTL states                                               | Localization/web tests and Next.js build                             |

The OIDC suite uses ephemeral keys and an in-process metadata/JWKS server. It does not call Microsoft or contain a real tenant, user, secret, or patient record.
