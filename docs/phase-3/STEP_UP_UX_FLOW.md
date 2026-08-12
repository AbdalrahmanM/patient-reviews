# Step-up UX Flow

1. A sensitive API request returns safe code `STEP_UP_AUTHENTICATION_REQUIRED`; the mutation did not occur.
2. The UX explains the interruption and requests a fresh CSRF value.
3. The browser sends a credentialed, CSRF-header-protected POST directly to the API-owned `/api/v1/auth/step-up/browser` endpoint with only the allowlisted purpose and validated localized staff return path. The API hostname therefore receives its host-only session cookie directly.
4. After the API validates the active session and CSRF binding and creates the governed transaction, it returns only the Entra authorization URL and the browser navigates to it.
5. The existing API callback validates provider/session/user/identity evidence, rotates the opaque session and CSRF state, and returns to a path containing only the safe `stepUp=complete` marker.
6. The UX announces successful additional verification and requires the administrator to review current server state and submit again.

No authorization code, token, claim, session reference, mutation body, or provider error is placed in the return URL or browser storage. There is no MFA/OTP simulation and no automatic mutation replay. Cancellation, mismatch, expiry, or provider failure follows the existing localized failure or reauthentication routes.
