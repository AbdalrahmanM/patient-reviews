# Phase 3 End-to-End Traceability

| Approved requirement                                         | Phase 3 implementation                                         | Verification                                       |
| ------------------------------------------------------------ | -------------------------------------------------------------- | -------------------------------------------------- |
| Entra single-tenant immutable identity; JIT grants no access | 3B1 OIDC/JIT and external identity link                        | synthetic OIDC, HTTP, persistence tests            |
| Opaque hashed server sessions, rotation, expiry, revocation  | 3B1/3B2 authentication repository and middleware               | unit, HTTP, PostgreSQL tests                       |
| Synchronizer CSRF                                            | 3B1 guard; 3C2 typed client                                    | CSRF negative HTTP and client-header tests         |
| Server-derived time-limited step-up                          | 3B2 transactions/callback; 3C2 interruption/review flow        | provider/service/HTTP and no-replay tests          |
| Default deny, permission, scope, explicit deny               | 3A central authorization service/guard                         | policy matrix and PostgreSQL tests                 |
| Independent doctor-data eligibility                          | 3A policy; 3C1 administration; 3C2 separate workflow           | policy/service/HTTP/UI contract tests              |
| Immediate disabled/inactive/freshness enforcement            | 3B2 middleware markers; 3C1 mutations                          | session and persistence integration tests          |
| Identity/assignment/deny/eligibility administration          | 3C1 API; 3C2 localized user detail                             | service/HTTP/repository/client/component tests     |
| Optimistic concurrency and last-admin invariant              | 3C1 versioned serializable mutations; 3C2 safe conflict states | concurrent persistence, HTTP-code, component tests |
| Read-only canonical RBAC                                     | 3A seed, 3C1 GET catalog, 3C2 structured view                  | seed, HTTP, security control inventory             |
| Session administration and force reauthentication            | 3B2/3C1 APIs; 3C2 user/self-service UX                         | HTTP/integration/client interaction tests          |
| Privacy-safe multilingual accessible presentation            | 3B1/3C2 Next.js and localization packages                      | TR/AR/EN/RTL, component, source and build checks   |
| Audit/outbox atomic evidence                                 | 3A-3C1 repositories/services                                   | rollback and integration tests                     |

No Phase 3 implementation provides survey, QR, response, case, report, notification, organization CRUD, production tenant configuration, Conditional Access, or break-glass behavior.
