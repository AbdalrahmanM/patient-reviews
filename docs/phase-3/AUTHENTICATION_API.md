# Authentication API

All routes are under `/api/v1/auth`, set privacy-safe responses, and are owned by the NestJS API.

| Method | Route                                   | Contract                                                                                                                                                                                                                  |
| ------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/login?locale=tr&returnPath=/tr/staff` | Validates locale/local staff path, persists a single-use transaction, and redirects to Entra.                                                                                                                             |
| GET    | `/callback?code=…&state=…`              | Consumes the transaction, exchanges/validates code and ID token, performs JIT, sets the opaque cookie, and redirects to the allowlisted web origin. Failure clears the cookie and redirects to a localized generic error. |
| GET    | `/session`                              | Returns `{authenticated:false}` or safe authentication strength, locale, opaque internal reference, and `AUTHORIZED`/`NO_ASSIGNMENT`; never tokens or assignment internals.                                               |
| GET    | `/csrf`                                 | Requires a valid session and returns a newly bound synchronizer token.                                                                                                                                                    |
| POST   | `/logout`                               | Requires session and CSRF token, revokes locally, clears the cookie, audits, and returns a provider logout URL containing no token.                                                                                       |

Cache control is `no-store` on redirect/session-sensitive boundaries. CORS accepts only configured origins. Arbitrary identity and role headers are ignored. Provider callback parameters are never reflected to error pages or logs.

**Source requirement.** The web does not validate Entra tokens or import Prisma; it calls this safe boundary. Authentication does not imply application access.

**[DECISION REQUIRED].** Real origins, Entra registration values, provider logout policy, and production browser settings remain deployment-owner inputs under DEC-017.
