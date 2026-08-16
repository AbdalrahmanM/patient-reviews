# Environment Variables

All real local values belong in ignored `.env` files. Committed examples contain synthetic placeholders only. Production values and key management are outside Phase 2A.

| Variable               | Consumer                | Required or behavior                                                            | Exposure                  |
| ---------------------- | ----------------------- | ------------------------------------------------------------------------------- | ------------------------- |
| `NODE_ENV`             | web, API, Worker        | `development`, `test`, or `production`; required on servers                     | Server/build              |
| `NEXT_PUBLIC_APP_ENV`  | web                     | `development`, `test`, `staging`, or `production`; defaults to valid `NODE_ENV` | Browser-safe public value |
| `API_HOST`             | API                     | Non-empty listen host                                                           | Server only               |
| `API_PORT`             | API                     | Digits, integer 1-65535                                                         | Server only               |
| `API_CORS_ORIGINS`     | API                     | One or more comma-separated HTTP(S) origins; normalized and deduplicated        | Server only               |
| `API_BODY_LIMIT_BYTES` | API                     | Integer 1,024-1,048,576                                                         | Server only               |
| `DATABASE_URL`         | API, Worker, Prisma CLI | Valid `postgresql:` or `postgres:` URL                                          | Secret/server only        |
| `POSTGRES_DB`          | local Compose           | Local database name                                                             | Local only                |
| `POSTGRES_USER`        | local Compose           | Local database user                                                             | Local only                |
| `POSTGRES_PASSWORD`    | local Compose           | Local-only password                                                             | Local secret              |
| `POSTGRES_PORT`        | local Compose           | Loopback port, default 5432                                                     | Local only                |

## Phase 3B1 authentication additions

| Variable                                                                                                                                      | Consumer | Required or behavior                                                                              | Exposure             |
| --------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------- | -------------------- |
| `ENTRA_TENANT_ID`, `ENTRA_CLIENT_ID`                                                                                                          | API      | UUIDs; no real committed values                                                                   | Secret/server only   |
| `ENTRA_CLIENT_SECRET`                                                                                                                         | API      | Confidential-client secret; required and synthetic only in examples; no production default        | Secret/server only   |
| `ENTRA_AUTHORITY`, `ENTRA_ALLOWED_ISSUER`                                                                                                     | API      | Exact configured tenant authority/issuer; HTTPS in production                                     | Server only          |
| `ENTRA_REDIRECT_URI`, `ENTRA_POST_LOGOUT_REDIRECT_URI`                                                                                        | API      | Absolute allowlisted URLs; HTTPS and approved web origin in production                            | Server only          |
| `AUTH_SESSION_COOKIE_NAME`, `AUTH_CSRF_COOKIE_NAME`                                                                                           | API      | Short non-identifying names; CSRF name is reserved in the synchronizer-token design               | Server configuration |
| `AUTH_SESSION_IDLE_TIMEOUT_SECONDS`, `AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS`, `AUTH_SESSION_ROTATION_SECONDS`, `AUTH_TRANSACTION_TTL_SECONDS` | API      | Positive ordered durations; production has no defaults                                            | Server configuration |
| `AUTH_TRANSACTION_ENCRYPTION_KEY`                                                                                                             | API      | Base64 32-byte AES key; synthetic local/test example only; production has no default              | Secret/server only   |
| `AUTH_COOKIE_SECURE`, `AUTH_COOKIE_SAME_SITE`, `AUTH_TRUST_PROXY`                                                                             | API      | Strict booleans/SameSite; production requires secure cookie and HTTPS                             | Server configuration |
| `STAFF_WEB_ORIGIN`                                                                                                                            | API, Web | Canonical externally reachable staff web origin used for browser-visible authentication redirects | Server only          |
| `STAFF_DEFAULT_RETURN_PATH`                                                                                                                   | API      | Validated local staff path                                                                        | Server only          |
| `NEXT_PUBLIC_API_BASE_URL`                                                                                                                    | web      | Browser-safe API origin only; never contains Entra or session secrets                             | Browser-public       |

The web parser selects only public keys and cannot return `DATABASE_URL` or any `ENTRA_*`/`AUTH_*` secret. API and Worker schemas parse only their own server contract and fail before bootstrap on missing or malformed required values. Development/test defaults are synthetic and non-production. No secret or production session duration has a production default; final production values remain DEC-017 decisions.

## Phase 3B2 step-up additions

| Variable                               | Consumer | Required or behavior                                                              | Exposure             |
| -------------------------------------- | -------- | --------------------------------------------------------------------------------- | -------------------- |
| `ENTRA_STEP_UP_REDIRECT_URI`           | API      | Dedicated absolute step-up callback; HTTPS in production                          | Server only          |
| `ENTRA_STEP_UP_POLICY_HINT`            | API      | Typed authentication-context identifier; committed value is synthetic             | Server only          |
| `AUTH_STEP_UP_TRANSACTION_TTL_SECONDS` | API      | Positive and no longer than ordinary login transaction TTL                        | Server configuration |
| `AUTH_STEP_UP_FRESHNESS_SECONDS`       | API      | Positive and shorter than/equal to idle timeout; bounded again by absolute expiry | Server configuration |
| `AUTH_STEP_UP_MAX_AGE_SECONDS`         | API      | Maximum accepted age of validated numeric provider `auth_time` evidence           | Server configuration |

These are implementation controls, not approved hospital governance values. Real policy identifiers, Conditional Access configuration, and final duration values remain DEC-017 inputs and have no usable production default.

## Phase 4B public distribution addition

| Variable                             | Consumer | Required or behavior                                                                                                                                                                         | Exposure             |
| ------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `PUBLIC_SURVEY_BASE_URL`             | API      | Exact public web origin used to construct `/survey/{opaqueReference}`; production HTTPS required; HTTP allowed only for localhost development/test; no credentials, path, query, or fragment | Server only          |
| `PUBLIC_SUBMISSION_COOLDOWN_SECONDS` | API      | Positive whole seconds, maximum 86400; defaults to `86400` (rolling 24 hours)                                                                                                                | Server configuration |

The committed example is synthetic localhost. Callers, host headers, and query parameters cannot override this origin.
