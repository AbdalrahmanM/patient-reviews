# Quality Gates

Run `pnpm check` before handoff. It executes formatting, typed lint, typechecking, coverage, builds, Prisma validation, and Compose validation. The individual commands are:

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:coverage
pnpm build
pnpm db:validate
pnpm db:generate
pnpm docker:config
git diff --check
```

CI repeats the gates from a frozen lockfile using pinned Node and pnpm versions, synthetic configuration, least-privilege repository permission, cancellation of superseded runs, and no deployment. A high-severity production dependency audit is also required in CI. No PostgreSQL service container is used because current automated tests isolate database behavior through `DatabasePort`.

Failures are not waived by broad lint disables, TypeScript suppression, skipped tests, or automatic major upgrades. Generated Prisma files and Next.js-owned `next-env.d.ts` are excluded from formatting/lint where applicable; the Prisma schema, configuration, and lockfile remain reviewed source artifacts.
