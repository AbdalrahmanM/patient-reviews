# Phase 3A Authorization Test Matrix

| Control                                                                      | Evidence                                              |
| ---------------------------------------------------------------------------- | ----------------------------------------------------- |
| Default deny; missing/unverified principal                                   | Authorization service and guard unit tests            |
| Client identity headers are ignored                                          | Guard integration-style Nest test                     |
| Disabled or unknown user denial                                              | Authorization service tests                           |
| Future, expired, and revoked assignment denial                               | Service unit and PostgreSQL repository tests          |
| Same-assignment permission and scope                                         | Multiple-assignment union-negative test               |
| Cross-department/IDOR-resistant denial                                       | Scope-policy and PostgreSQL-backed API tests          |
| Department, organization, unit, floor/location intersection, QR/object scope | Scope-policy unit tests                               |
| Explicit deny overrides another grant                                        | Service unit and PostgreSQL-backed API tests          |
| Doctor role restriction plus independent eligibility                         | Unit, administration, and PostgreSQL-backed API tests |
| Step-up decision                                                             | Service and guard tests                               |
| Phone-decrypt direct-grant and role restrictions                             | Permission-policy and administration tests            |
| Super Admin-only/survey-management restrictions                              | Canonical RBAC matrix tests                           |
| Export permissions and audit-on-success                                      | Canonical mapping and authorization audit tests       |
| Safe denial payload; token/secret rejection                                  | Security package and PostgreSQL audit tests           |
| Mutation plus audit atomicity                                                | PostgreSQL duplicate-audit rollback test              |
| Append-only audit storage                                                    | PostgreSQL trigger test                               |
| Seed completeness/idempotency/no user                                        | PostgreSQL seed test and two explicit seed executions |

All fixtures use opaque synthetic UUIDs and contain no real identity or patient data.
