# Phase 5C1 Test Matrix

| Behavior                                                                      | Focused evidence                                                    |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Bounded authorized queue, loading, empty, error/retry, denial                 | `case-ui.test.tsx`                                                  |
| Priority/status text, safe scope display, detail navigation                   | `case-ui.test.tsx`                                                  |
| One Case with multiple triggering ratings; internal scope values hidden       | `case-ui.test.tsx`                                                  |
| Versioned transition, duplicate prevention, stale refresh, invalid transition | `case-ui.test.tsx`                                                  |
| Existing authenticated CSRF exchange                                          | `case-ui.test.tsx`                                                  |
| Turkish, Arabic, English, Arabic RTL, and LTR-isolated rating tokens          | `case-ui.test.tsx`, `case-shell.test.tsx`                           |
| Mutation-denial message and mounted-page read-only lifecycle controls         | `case-ui.test.tsx`                                                  |
| Active Case navigation without an active Survey item                          | `case-shell.test.tsx`                                               |
| Responsive semantic structure                                                 | Native forms/lists/definition lists plus existing staff breakpoints |

The final focused Phase 5C1 set passes 16/16 tests. A successful lifecycle mutation was not manually exercised because the approved demo harness has no suitable update-authorized synthetic session; the automated backend/HTTP/UI evidence remains passing. The final handoff records the exact targeted test, typecheck, lint, build, and Git checks executed.
