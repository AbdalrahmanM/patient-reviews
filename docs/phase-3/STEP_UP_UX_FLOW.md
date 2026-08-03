# Step-up UX Flow

1. A sensitive API request returns safe code `STEP_UP_AUTHENTICATION_REQUIRED`; the mutation did not occur.
2. The UX explains the interruption and requests a fresh CSRF value.
3. A same-origin form submits only CSRF, the allowlisted purpose (`SECURITY_ADMINISTRATION` or `SESSION_REVOCATION`), and a validated localized staff return path to the web handoff route.
4. The server handoff forwards the authenticated cookie and CSRF header to `POST /api/v1/auth/step-up`, accepts only the approved 303 redirect, and navigates to Entra.
5. The existing API callback validates provider/session/user/identity evidence, rotates the opaque session and CSRF state, and returns to a path containing only the safe `stepUp=complete` marker.
6. The UX announces successful additional verification and requires the administrator to review current server state and submit again.

No authorization code, token, claim, session reference, mutation body, or provider error is placed in the return URL or browser storage. There is no MFA/OTP simulation and no automatic mutation replay. Cancellation, mismatch, expiry, or provider failure follows the existing localized failure or reauthentication routes.
