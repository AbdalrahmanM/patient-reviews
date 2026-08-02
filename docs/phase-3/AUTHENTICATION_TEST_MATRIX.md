# Authentication Test Matrix

| Area                 | Evidence                                                     | Covered behavior                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Environment          | `packages/config/src/environments.test.ts`                   | Tenant/client syntax, URLs, origin/cookie/timeout relationships, HTTPS/secret production failures, client secret non-exposure                                           |
| Crypto and paths     | `packages/security/src/authentication.test.ts`               | Random opaque values, RFC 7636 S256, hashing/timing-safe match, AES-GCM/tamper, local-path rejection, MFA mapping                                                       |
| Service rules        | `apps/api/src/authentication/authentication.service.test.ts` | login transaction, unsafe return, expiry/replay, nonce flow, JIT no grants, disablement, idle/absolute expiry, rotation, CSRF                                           |
| OIDC/JWKS            | `apps/api/src/authentication/oidc.client.test.ts`            | ephemeral RSA key, issuer/audience/tenant/object/nonce/lifetime/signature checks, key rotation, metadata/network failure                                                |
| HTTP/E2E             | `apps/api/test/authentication.http.test.ts`                  | redirect, callback cookie, privacy-safe failure, safe session shape, header injection, no assignment, invalid-cookie clear, CSRF logout/revocation                      |
| Database integration | `packages/database/src/authentication.integration.test.ts`   | migration, single-use/concurrent consume, expiry, concurrent JIT uniqueness/no assignments, audit/outbox atomicity and rollback, session lookup/rotation/revoke/cleanup |
| Web UX               | `apps/web/app/foundation.test.tsx` and localization tests    | TR/AR/EN content, Arabic RTL, sign-in/no-access/error/signed-out states, no password/role selector                                                                      |

The OIDC suite is fully synthetic: it creates ephemeral keys and an in-process metadata/JWKS provider and never calls Microsoft. Service fakes prove code/verifier handoff and callback replay behavior; strict token tests prove the returned ID-token checks. No disabled/focused test or production fixture is used.

Security assertions additionally cover default deny after JIT, old-token invalidation, raw-token absence from persisted/audit inputs and browser-visible session responses, cookie HttpOnly behavior, open-redirect rejection, and client-supplied identity rejection.

The final verification record belongs in `PHASE_3B1_REVIEW_REPORT.md`; results are recorded only after the full Windows, PostgreSQL, and clean Linux gates finish.
