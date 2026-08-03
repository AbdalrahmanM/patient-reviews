# Self-service Session Management

The authenticated API foundation provides:

- `GET /api/v1/auth/sessions`
- `POST /api/v1/auth/sessions/revoke-others`
- `POST /api/v1/auth/sessions/:sessionReference/revoke`

Mutations require synchronizer CSRF. Results are restricted to the authenticated internal user. The reference is a random, unique UUID separate from the secret session token, token hash, and internal session ID. Listing exposes only reference, current flag, creation/last-seen/absolute-expiry times, authentication-strength category, and revoked state. It stores or returns no IP address, raw user agent, identity claim, or device fingerprint.

Revoking the current reference clears the cookie. An unknown or another user's reference produces the same non-disclosing `revoked: false` result.
