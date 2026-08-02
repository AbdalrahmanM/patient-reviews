# Toolchain Baseline

## Selected stable baseline

| Tool or foundation                       |           Exact version | Purpose and compatibility basis                                                                                                                        |
| ---------------------------------------- | ----------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Node.js                                  |             24.18.0 LTS | Pinned by `.nvmrc` and CI; compatible with Next.js 16 and NestJS 11 minimums. Local inspection used 24.18.1 within the supported Node 24 engine range. |
| Corepack                                 |        0.35.0 inspected | Activates the exact pnpm release.                                                                                                                      |
| pnpm                                     |                 11.18.0 | Exact `packageManager`, engine, and CI version.                                                                                                        |
| TypeScript                               |                   6.0.3 | Stable compiler selected within typescript-eslint 8.65.0's supported range; TypeScript 7 was not selected.                                             |
| Next.js                                  |                 16.2.12 | Stable App Router web framework.                                                                                                                       |
| React / React DOM                        |                  19.2.8 | Exact matching runtime pair supported by the selected Next.js line.                                                                                    |
| NestJS                                   |                 11.1.28 | Stable API, platform, testing, and Worker framework packages.                                                                                          |
| Prisma CLI / Client / PostgreSQL adapter |                   7.9.1 | Matching Prisma 7 packages using `prisma.config.ts` and the driver-adapter model.                                                                      |
| ESLint / `@eslint/js`                    |                  9.39.5 | Newest stable line compatible with all selected Next.js 16 ESLint plugin peer ranges; ESLint 10 was rejected after peer verification.                  |
| typescript-eslint                        |                  8.65.0 | Typed strict and stylistic lint rules.                                                                                                                 |
| Prettier                                 |                   3.9.6 | Formatting baseline.                                                                                                                                   |
| Vitest / V8 coverage                     |                  4.1.10 | Deterministic shared unit and foundation integration testing.                                                                                          |
| Testing Library React / DOM / jest-dom   | 16.3.2 / 10.4.1 / 7.0.0 | Accessible React component assertions in jsdom.                                                                                                        |
| supertest                                |                   7.2.2 | In-memory NestJS HTTP contract tests.                                                                                                                  |
| Tailwind CSS / PostCSS plugin            |                   4.3.3 | Minimal token-driven web and UI styling.                                                                                                               |
| Zod                                      |                   4.4.3 | Fail-fast typed environment parsing.                                                                                                                   |
| PostgreSQL image                         |             18.3-alpine | Exact local-development image; registry manifest verified before selection.                                                                            |

All manifest versions are exact. The generated `pnpm-lock.yaml` is the install source of truth. Registry metadata was checked before scaffolding; no alpha, beta, RC, canary, nightly, or experimental framework release was selected.

Audit-driven stable transitive overrides are exact: `postcss` 8.5.25 and `sharp` 0.35.3. They replace Next.js's older locked versions after the audit identified high-severity findings affecting PostCSS up to 8.5.17 and Sharp before 0.35.0.

## Additional dependency rationale

- `@nestjs/config`, `dotenv`: isolated validated configuration boundaries; `.env` is local only.
- `class-validator`, `class-transformer`: NestJS global DTO validation and transformation.
- `helmet`: maintained Express security-header middleware instead of custom header replication.
- `@prisma/adapter-pg`, `pg`: Prisma 7's official PostgreSQL driver-adapter path.
- `tsx`: TypeScript development-process runner only; builds execute emitted JavaScript.
- `eslint-plugin-import-x`: import ordering and cycle checks not supplied by core ESLint.
- `cross-env`: portable synthetic `DATABASE_URL` for Prisma commands on Windows and CI.

The packages are established ecosystem dependencies under their respective published licenses. No large UI kit, monorepo orchestrator, logging framework, authentication library, cloud SDK, or business-feature dependency was introduced.
