# Step-up Authentication

## Implemented protocol

**Source requirement.** `STEP_UP_VERIFIED` is a server-derived, time-bounded state. `POST /api/v1/auth/step-up` requires the active opaque session and synchronizer CSRF token, accepts one `StepUpPurpose`, validates a same-locale `/staff` return path, and starts a new Entra Authorization Code Flow with PKCE S256. State, nonce, verifier, transaction ID, and callback are distinct from login and CSRF state.

The dedicated transaction binds the session, internal user, active external identity, purpose, required strength, safe return path, locale, expiry, request ID, and correlation ID. State and nonce are SHA-256 hashes; the verifier is AES-GCM protected. Transactions are short-lived and single-use.

The callback validates the normal strict issuer, audience, signature, lifetime, tenant, immutable object ID, nonce, and PKCE boundary plus the configured synthetic authentication-context claim and fresh numeric `auth_time`. It rejects account switching and never performs JIT provisioning. Success rotates the opaque token and CSRF binding, preserves absolute expiry, and records `STEP_UP_VERIFIED` until the shorter configured freshness deadline. The sensitive operation must be retried and fully reauthorized.

## Evidence and limits

Accepted provider categories are exact configured `acr` plus fresh `auth_time` from a strictly validated ID token. Mutable profile claims and browser assertions are not accepted. No provider token or raw claim set is stored.

**[DECISION REQUIRED].** `ENTRA_STEP_UP_POLICY_HINT` is typed and synthetic in examples. Production Conditional Access/authentication-context configuration, MFA governance, and freshness values remain DEC-017 deployment decisions. The implementation does not claim that `prompt=login` or the hint alone configures production MFA.
