# Session Revocation and Forced Reauthentication

Revocation is a server-side timestamp and reason on `AuthSession`; rotating or revoking replaces/invalidates the token hash immediately. `SessionAdministrationService.forceReauthentication` first runs central `user.manage` authorization with `STEP_UP_VERIFIED`, then atomically advances `securityStamp`/`sessionsValidAfter`, revokes every active session for the target user, and writes `AUTH_SECURITY_STAMP_CHANGED` and `AUTH_ALL_USER_SESSIONS_REVOKED` audit/outbox rows.

Self-service operations revoke the current user's referenced session or every other current-user session. Repository predicates include the authenticated internal user, preventing cross-user reference use. No provider-wide account revocation is claimed. No concurrent-session limit or final duration is introduced.
