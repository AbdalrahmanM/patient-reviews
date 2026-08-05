# Phase 4C1 Test Matrix

| Area                     | Evidence                                           | Expected result                                                                                                                                                                           |
| ------------------------ | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Locale and accessibility | `survey-ui.test.tsx`, `survey-components.test.tsx` | TR/AR/EN, Arabic RTL, labels, keyboard reorder, status/error semantics                                                                                                                    |
| Survey administration    | component and API-client tests                     | bounded list, filters, editor, translations, questions, readiness, confirmation                                                                                                           |
| Concurrency/security     | `survey-api.test.ts`                               | 401/403/404/409/412, step-up, CSRF, credentials, strict response parsing                                                                                                                  |
| QR administration        | component/API tests                                | lifecycle/resolution separation, unavailable binding, published-only selection, retained context, immutable history, stale refresh, credentialed SVG/PNG preview/download and safe errors |
| Public route             | `survey-ui.test.tsx`                               | language switch, conditional controls, generic unavailable, no submission request                                                                                                         |
| Harness refusal/cleanup  | `demo-survey-ui.test.ts`                           | production/nonlocal refusal and isolated Compose cleanup arguments                                                                                                                        |
| Isolated demonstration   | `pnpm demo:survey-ui smoke`                        | migrations, real protected APIs, publish/bind/activate, public manifest/page, no response tables                                                                                          |
| Repository regression    | root quality gates                                 | formatting, lint, types, unit, coverage, integration, build, audits, peers, Compose                                                                                                       |

The smoke sequence uses PostgreSQL 18.3 and synthetic data only. It verifies no response or answer persistence model exists after the public page is rendered.

Final results: 198 unit/component/HTTP tests, 34 PostgreSQL integration tests, 20 focused Phase 4C1 tests, a 59-route production build, and the isolated demo smoke all pass. Coverage is 48.87% statements, 39.25% branches, 41.73% functions, and 50.57% lines.
