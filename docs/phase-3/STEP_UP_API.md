# Step-up and Session API

All routes are under `/api/v1/auth`, use `Cache-Control: no-store` at redirect/session-sensitive boundaries, and return privacy-safe errors.

| Method | Route                                | Contract                                                                                                                                                                           |
| ------ | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/step-up`                           | Active session + CSRF; body contains allowlisted `purpose` and optional safe local `returnPath`; returns a 303 Entra redirect.                                                     |
| POST   | `/step-up/browser`                   | Active session + CSRF; creates the same bound transaction and returns only its Entra authorization URL so a cross-origin Web client can navigate without proxying the API cookie.  |
| GET    | `/step-up/callback`                  | Requires the original active session; consumes one bound transaction, strictly validates provider evidence, rotates the cookie, and redirects without code/state/token parameters. |
| GET    | `/sessions`                          | Lists only the current user's privacy-minimized opaque session references.                                                                                                         |
| POST   | `/sessions/revoke-others`            | CSRF-protected revocation of every other session owned by the current user.                                                                                                        |
| POST   | `/sessions/:sessionReference/revoke` | CSRF-protected ownership-checked revocation; clears the cookie when current.                                                                                                       |

Purpose codes are `PHONE_DECRYPT`, `SECURITY_ADMINISTRATION`, `SESSION_REVOCATION`, `SENSITIVE_EXPORT`, and `OTHER_APPROVED_SENSITIVE_ACTION`. The API never accepts a caller-defined permission or authentication strength.
