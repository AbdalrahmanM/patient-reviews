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

The web parser selects only public keys and cannot return `DATABASE_URL`. API and Worker schemas parse only their own server contract and fail before bootstrap on missing or malformed required values. No secret has a production default.
