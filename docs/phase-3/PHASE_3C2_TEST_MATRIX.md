# Phase 3C2 Test Matrix

| Concern                                                          | Automated/manual evidence                                                       |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Typed safe parsing, malformed response rejection                 | `administration-api.test.ts` and strict TypeScript                              |
| Safe GET vs unsafe CSRF behavior                                 | API-client tests and existing API CSRF HTTP tests                               |
| 401/403/step-up/404/stale/last-admin mapping                     | API-client/component tests and administration HTTP tests                        |
| Pagination/filter/reference safety                               | `user-list.test.tsx`, API DTO/HTTP and repository integration tests             |
| Confirmation, focus, Escape, duplicate prevention                | `admin-ui.test.tsx` plus source review                                          |
| Lifecycle/identity/assignment/deny/eligibility/session contracts | Phase 3C1 service, HTTP, and PostgreSQL suites plus Phase 3C2 typed consumers   |
| Catalog read-only/effective access backend-owned                 | catalog component, browser security test, Phase 3C1 HTTP tests                  |
| Step-up no replay/no persisted payload                           | browser security test, handoff-route source review, Phase 3B2 tests             |
| Self-service ownership and current-session clearing              | Phase 3B2 HTTP/integration tests and session-manager component contract         |
| TR/AR/EN and Arabic RTL                                          | localization tests, web foundation tests, localized route build                 |
| No database/Prisma/server-secret browser boundary                | `administration.security.test.ts`, ESLint import boundaries, build/source scans |
| No mutable canonical mapping endpoint/control                    | administration HTTP test, browser security test, route/control inventory        |

Acceptance additionally requires formatting, lint, strict typecheck, unit/HTTP tests, coverage, PostgreSQL migrations/integration, production build, Prisma validation, audits, peer checks, combined `pnpm check`, Compose validation, Git diff validation, secret/data/artifact scans, and clean Node 24 Linux verification.
