# Microsoft Entra OIDC Foundation

## Governed baseline

**Source requirement.** Production staff authentication is Microsoft Entra ID, restricted to one configured hospital tenant. Identity is `tenant ID + object ID`; mutable profile claims are neither matched nor persisted. The API owns OIDC and sessions. Phase 3B1 implements Authorization Code Flow with PKCE S256 and no development bypass.

## Boundary and validation

`MsalOidcClient` uses `@azure/msal-node` for authorization URL creation and confidential-client code exchange. `jose` validates the returned ID token against the discovered JWKS using RS256, exact issuer and audience, signature, `exp`, `iat`, nonce, `tid`, `oid`, and `sub`. The tenant must equal `ENTRA_TENANT_ID`, `oid` must be a UUID, and ambiguous/missing assurance claims map conservatively to `STANDARD`. Tokens and the MSAL cache are not persisted.

Discovery fails closed on timeout, redirects, malformed metadata, issuer mismatch, cross-origin endpoints, and non-HTTPS production endpoints. Callback errors are mapped to a localized generic browser result; provider detail and claims are not disclosed.

The short-lived database transaction stores SHA-256 state and nonce hashes, an AES-256-GCM-protected PKCE verifier, a validated local staff return path, locale, lifecycle timestamps, and safe request/correlation IDs. Consumption is atomic and single-use. Cleanup is bounded to 500 expired/terminal records per call and is not scheduled in Phase 3B1.

## Dependencies

- `@azure/msal-node` 5.4.3: Microsoft-maintained, stable, MIT-licensed confidential-client implementation; avoids custom authorization-code exchange.
- `jose` 6.2.6: stable, maintained, MIT-licensed standards implementation for strict JWT/JWKS verification and key rotation. It replaced an initially considered newer release because the workspace release-age supply-chain rule rejected that release.

No Passport strategy or generic authentication framework was added. Cryptographic primitives use Node.js standard crypto; no JWT signature protocol was implemented locally.

MSAL 5.4.3's CommonJS declaration re-exports its ESM declaration, which TypeScript 6 rejects during Node16 CommonJS emit. `apps/api/types/msal-node-build.d.ts` supplies a narrow build-only contract for the exact MSAL members used; runtime resolution still uses Microsoft's supported CommonJS export. Strict library checking remains enabled. The shim documents its removal condition and does not alter runtime behavior.

## Decisions

**Recommendation.** Configure one confidential Entra app registration whose callback and post-logout URI exactly match the validated environment.

**[DECISION REQUIRED].** DEC-017 still governs the real tenant/client/secret, Conditional Access and MFA frequency, production redirect origins, and operational key custody. Synthetic examples are not deployable production configuration.
