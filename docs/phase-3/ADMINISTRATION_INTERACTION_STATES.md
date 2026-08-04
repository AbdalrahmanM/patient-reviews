# Administration Interaction States

| State                      | UX behavior                                                                         | Authority/recovery                               |
| -------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------ |
| Initial/background loading | Polite named loading status; existing state is not falsely changed                  | Abort or discard obsolete reads                  |
| Empty                      | Localized no-record message; no hidden count inferred                               | Server page is authoritative                     |
| 401/session expired        | Localized sign-in-again route                                                       | No client refresh-token behavior                 |
| 403 forbidden              | Privacy-safe no-access state                                                        | No identity enumeration                          |
| 403 step-up required       | Explain that no action occurred; offer approved step-up purpose                     | Administrator reviews and resubmits after return |
| 404                        | Same privacy-safe unavailable state                                                 | No existence disclosure beyond governed contract |
| 409 stale/duplicate        | Preserve server state, discard stale edit after refresh, never auto-retry           | API concurrency result is authoritative          |
| 409 last `SUPER_ADMIN`     | Explain invariant without naming another administrator or offering bypass           | Original state remains                           |
| 400 validation             | Localized required/interval/scope guidance; backend validates again                 | Correct and resubmit manually                    |
| Network/server             | Localized generic recovery with refresh                                             | No stack/provider/database detail                |
| Success                    | Announce only after server confirmation, then refresh related data/effective access | Audit/outbox evidence remains backend-owned      |

Confirmation dialogs receive focus, trap Tab within their controls, close on Escape when no submission is pending, and restore focus to their trigger. Buttons are disabled during submission to prevent duplicate unsafe requests.
