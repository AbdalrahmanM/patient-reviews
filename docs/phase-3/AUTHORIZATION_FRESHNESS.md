# Authorization Freshness

`InternalUser.authorizationVersion`, `securityStamp`, and `sessionsValidAfter` are server-side freshness authorities. Each session records the authorization version and security stamp at issue. Middleware reloads the current user and external identity on every authenticated request and rejects the session when either issue marker is stale or the session predates `sessionsValidAfter`.

Assignment creation/revocation/expiry, explicit-deny creation, doctor-eligibility creation, and user disablement increment authorization freshness transactionally with their governed audit/outbox records. Disablement also advances the security stamp and `sessionsValidAfter`. Current assignments, denies, scopes, and doctor eligibility are still loaded by the central authorization engine; session markers never grant access.

A mismatch fails closed, revokes the stale session, clears the browser cookie through middleware, and emits `AUTH_STALE_SESSION_REJECTED` plus `AUTH_SESSION_REAUTH_REQUIRED`. Permission increases do not create browser claims. Role mapping and future deny/eligibility revocation administration must use the same version-change rule when those approved mutation services are introduced.
