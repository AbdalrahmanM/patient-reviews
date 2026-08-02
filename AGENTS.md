# Medar Patient Experience Platform - Repository Instructions

These instructions are mandatory for every Codex task performed in this repository. They apply from the repository root downward unless a more specific `AGENTS.md` adds stricter rules without contradicting this file.

## 1. Authority and source of truth

- Treat `docs/source/Technical_Architecture_Implementation_Plan.docx` as the preserved primary architecture source.
- Use `docs/architecture/TECHNICAL_ARCHITECTURE.md` as its readable transcription and `docs/TRACEABILITY_MATRIX.md` to follow requirements into implementation and tests.
- Do not silently reinterpret, weaken, or replace a source requirement.
- Keep three categories explicit in design and implementation work:
  - **Source requirement:** stated by the primary source or an approved owner decision.
  - **Recommendation:** proposed engineering guidance that is not yet approved.
  - **[DECISION REQUIRED]:** an unresolved choice requiring project-owner approval.
- Record contradictions, ambiguities, scope changes, and missing decisions in the appropriate governance document.
- The approved technology stack or architecture may change only through an approved Architecture Decision Record (ADR).

## 2. Architecture

- Build a **Modular Monolith**, not Microservices.
- Use a **pnpm monorepo**.
- Use **Next.js with TypeScript** for the patient interface and the shared staff dashboard.
- Use a standalone **NestJS API with TypeScript**, organized into clear modules.
- Use a **separate Worker** for scheduled reports, notifications, and asynchronous work.
- Use **PostgreSQL** with **Prisma ORM**.
- Target the documented **Microsoft Azure** architecture.
- Keep frontend, API, and Worker boundaries explicit even though they share one repository.
- Business modules must own their domain rules and expose deliberate interfaces; do not reach into another module's persistence internals.
- Future external integrations must use explicit versioned contracts and the integration outbox. Do not directly couple core database transactions to an external hospital system.
- Do not introduce Microservices, distributed data ownership, or independent service deployment without an approved ADR.

## 3. Code quality

- Enable and preserve TypeScript strict mode.
- Do not use implicit or explicit `any`.
- Do not use `@ts-ignore` without a documented exceptional reason and a narrowly scoped follow-up.
- Maintain clear module boundaries and dependency direction.
- Prefer small, focused functions, components, services, and modules.
- Avoid unnecessary abstraction, speculative frameworks, and premature generalization.
- Business logic must not live in controllers, route handlers, transport adapters, or React components.
- Do not duplicate authorization rules across controllers, pages, or modules; centralize policy evaluation and enforce it on the backend.
- Do not hide failures, swallow errors, or leave empty `catch` blocks.
- Use typed domain errors and safe external error responses; never expose stack traces or sensitive internals.

## 4. Security and privacy

- Enforce RBAC and data-scope/row-level authorization on the backend for every protected operation and query.
- Never rely on hidden UI controls, client routes, or frontend state for authorization.
- Validate every external input on the server, including DTOs, query parameters, headers, files, QR codes, cookies, and integration messages.
- Apply client-side validation for usability, never as a substitute for server-side validation.
- Never commit secrets, credentials, private keys, connection strings, or production `.env` content.
- Never log phone numbers, authentication or idempotency tokens, session identifiers, or sensitive patient data.
- Use secure-by-default cookies, headers, API endpoints, sessions, error responses, CORS, CSP, CSRF defenses, request limits, and transport encryption.
- Do not place sensitive data, department details, patient information, or other internal information in URLs or QR payloads.
- Create audit events for security-relevant actions, including sign-in, authorization changes, survey publication, phone-number decryption, report export, case status changes, and unauthorized access attempts.
- Preserve least privilege. Any break-glass or elevated-access behavior requires an approved design and complete auditing.

## 5. Data and persistence

- Published survey versions are immutable.
- Historical responses must remain linked to the exact survey version answered.
- All database schema changes require checked-in Prisma migrations.
- Destructive migrations, irreversible data transformations, and production data deletion require explicit approval.
- Encrypt phone numbers at the application level, protect keys outside the codebase, restrict decryption by permission, mask numbers in list views, and audit every decryption.
- Data deletion, anonymization, archival, backup retention, log retention, and legal holds must follow an approved policy. Do not invent retention periods.
- Preserve case activity history and audit integrity subject to the approved retention and privacy policy.
- Write integration-outbox records atomically with the business transaction that produces them.

## 6. Frontend and content

- Design the patient experience mobile-first.
- Use accessible, semantic components with keyboard support, visible focus, appropriate labels, and screen-reader-compatible status/error handling.
- Support Turkish, Arabic, and English from the beginning.
- Support right-to-left layout and content behavior for Arabic.
- Do not hard-code patient-facing content, validation messages, survey text, or thank-you messages.
- Every form must have both client-side and server-side validation.
- Keep patient-facing pages free of sensitive information in URLs and client-visible diagnostics.

## 7. Testing and verification

- Add tests appropriate to every behavior change.
- Unit tests are required for business rules, calculations, state transitions, validation, and permission policy decisions.
- Integration tests are required for Prisma/database behavior, migrations, authorization scope, encryption boundaries, outbox behavior, and external adapters.
- E2E tests are required for critical patient and staff workflows, including survey submission, survey publication, scoped access, case follow-up, and security-sensitive operations.
- Include negative authorization and validation cases, not only successful paths.
- A task is not complete while lint, formatting checks, typecheck, tests, or build fail.
- If a required verification cannot be run, state exactly what was not run and why; do not report an unverified result as passing.

## 8. Change discipline

- Do not change the approved technology stack without an approved ADR.
- Do not introduce a package without a documented justification, security/license consideration, and confirmation that existing platform capabilities are insufficient.
- Do not modify unrelated files or overwrite user changes.
- Do not leave unexplained TODOs, disabled or skipped tests, placeholder implementations, silent fallbacks, or dead code.
- Keep changes small and traceable to a requirement, decision, issue, or explicit user request.
- Update traceability, status, decision, and changelog documents when a change affects their facts.
- Summarize every change and report all commands executed in the task handoff.

## 9. Completion gate

Before declaring a future implementation task complete:

1. Confirm the change matches a source requirement or approved decision.
2. Confirm authorization and privacy implications were reviewed.
3. Run relevant lint, typecheck, tests, and build commands.
4. Update documentation and traceability where needed.
5. Report changed files, verification results, migrations, packages, remaining risks, and unresolved decisions.

## 10. Phase 2 workspace commands and boundaries

- Use Node 24 LTS and the exact pnpm version in the root `packageManager` field; install with `pnpm install --frozen-lockfile` after the lockfile exists.
- Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test:coverage`, `pnpm build`, `pnpm db:validate`, and `pnpm docker:config` before implementation handoff. `pnpm check` runs the combined gate.
- Applications may import private `@medar/*` packages but must not import another application. Packages must never import from `apps/`. The web application must not import `@medar/database` or server-only environment contracts.
- Keep local values in ignored root and `infrastructure/local` `.env` files created from their `.env.example` files. Never add real credentials, patient data, or production configuration to examples or tests.
- `packages/database/src/generated/`, build output, and coverage are generated and ignored. Review and commit `prisma/schema.prisma`, `prisma.config.ts`, migrations when models are later approved, and `pnpm-lock.yaml`.
- Do not add a Prisma model, migration, business module, authentication/authorization behavior, scheduled job, or external connector without an explicitly approved implementation task and the required traceability/tests.
