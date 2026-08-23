# Changelog

## 2026-08-23 — Stable Room Survey purpose

- Added the persisted `SurveyPurpose` classification (`GENERAL`, `ROOM_EXPERIENCE`) to `SurveyTemplate`, with `GENERAL` as the backward-compatible default and a governed migration backfill limited to templates evidenced by bindings to explicit Room contexts.
- Replaced Room Survey discovery and editor behavior based on machine-code prefixes with the persisted purpose across creation, administration, and Floor distribution selection.
- Added regressions proving arbitrary Room Survey codes work, Room-like generic codes remain excluded, unsupported purpose values are rejected, and existing draft question editing/deletion remains on immutable version-history paths.

## 2026-08-22 — Room survey administration and evaluation attribution

- Added a schema-free Room Experience survey administration route that reuses `SurveyTemplate`, the existing multilingual question editor, readiness validation, immutable publication, and the proven one-published-version-to-many-Room-QR binding workflow.
- Added explicit Room workflow navigation from Surveys, QR Sources, and Floor administration, including safe return-to-distribution navigation and no automatic binding mutation.
- Exposed immutable Hospital/Building/Floor/Room response snapshot labels in evaluation list/detail contracts and added authorization-composed Building, Floor, and Room snapshot filters.
- Preserved RBAC, step-up, QR identities, published survey immutability, duplicate prevention, FacilityIssue behavior, and the database schema.

## 2026-08-22 — Room QR distribution projection consistency

- Corrected Organization/Locations Room QR lifecycle projection to use current `QrSourcePlacement` records instead of optional Survey bindings, with an immediate post-mutation reload.
- Unified Room QR list and detail primary labels around the localized governed physical path while retaining the technical machine code as secondary administration metadata.
- Updated published Survey detail to project every current non-retired QR binding to the exact SurveyVersion, including multiple Room QR distributions, instead of inspecting only the legacy Survey-centric QR machine code.
- Added Web and PostgreSQL 18.3 coverage for unbound operational Room QRs, lifecycle state, post-provision refresh, Room labels, current multi-Room Survey distribution, and retired/history exclusion without schema, identity, Step-up, RBAC, or duplicate-guard changes.

## 2026-08-22 — Shared Room Survey distribution

- Added protected preview/confirmation for binding one published Survey version to multiple existing operational Room QR sources, including already-bound no-ops, explicit replacement confirmation, serializable final revalidation, and preserved binding/response history.
- Corrected governed Room QR detail and generated artifact targets to the stable `/p/{reference}` landing while preserving `/survey/{reference}` for legacy non-Room sources.
- Added typed `ROOM_QR_ALREADY_EXISTS` duplicate provisioning feedback, localized TR/AR/EN administration UX, and PostgreSQL coverage for shared versions, distinct Room snapshots, stable QR identities, and later version rebinding without historical-response rewrites.

## 2026-08-21 — Unified protected-mutation Step-up UX

- Unified the existing Entra Authentication Context handoff across staff Survey and QR mutation consumers, including Survey archive/publish/withdraw/removal and QR create/bind/lifecycle/rotation/removal flows.
- Preserved typed `STEP_UP_AUTHENTICATION_REQUIRED` errors through mutation handlers so they render exact localized TR/AR/EN verification controls instead of the generic safe failure state.
- Preserved explicit review and resubmission after verification: no destructive mutation payload is persisted or automatically replayed, and unrelated authorization failures remain non-Step-up errors.

## 2026-08-21 — Owner-optional Room QR and Step-up workflow UX

- Recorded the owner-approved superseding policy that Room ownership is governed but optional for QR placement/provisioning; no owner or Department attribution is fabricated, and report/submission-time owner evidence remains nullable.
- Aligned Room QR preview and transactional creation eligibility, preserved all QR mutation Step-up enforcement, and added an actionable localized Microsoft verification handoff that restores the bulk preview and selection for explicit retry.

## 2026-08-21 — R4 bulk Room and QR provisioning

- Added bounded Floor-level Room and Room QR preview/confirmation operations with atomic transactions, deterministic localized Room generation, existing placement concurrency protection, and optional shared Survey binding.
- Added localized responsive R1B administration controls; individual QR artifacts remain the download path and bulk print packs remain deferred.

## 2026-08-21 — Independent Room QR placement

- Added effective `QrSourcePlacement`, governed-binding compatibility backfill, Survey-optional Room landing resolution, and Facility Issue resolution through placement.
- Preserved opaque QR references, legacy Survey QR behavior, and historical `SurveyResponse.qrSourceBindingId` attribution; bulk provisioning remains deferred.

## 2026-08-21 — R3 Facility Issue core and Room operations

- Added the separate `FacilityIssue` aggregate with immutable reporting occurrences, immutable R1A-aligned Room/location/owner snapshots, controlled status history, audit, and integration-outbox events.
- Added concurrency-safe Room/category/subcategory active-problem linking using PostgreSQL partial uniqueness, transaction advisory locking, serializable bounded retries, and disposable PostgreSQL 18.3 concurrency coverage.
- Activated the localized public Room problem flow and added a dedicated localized staff queue/detail with independent permissions. No patient identity, clinical/emergency workflow, rich assignment/routing, SLA escalation, external notification delivery, HIS/asset integration, bulk QR, Azure deployment, or Pilot DB use was added.

## 2026-08-21 — R2 public Room QR landing foundation

- Added the privacy-minimized anonymous Room service-point resolver and localized `/p/:publicSourceReference` patient landing using the existing stable opaque QR identity.
- Added derived Survey and coming-soon Facility Issue capability states, generic lifecycle/error handling, TR/AR/EN and RTL UX, and the visible medical-emergency boundary.
- Preserved the legacy Survey route, submission/CSRF/duplicate/snapshot behavior, staff authorization, QR lifecycle, and schema; no migration or public mutation was added. R3 remains pending.

## 2026-08-21 - Room QR R1B physical-context administration

- Replaced the flat Organization/Locations editor with a responsive, keyboard-operable physical hierarchy and detail experience for Hospital, Building, Floor, Room, and Service Point, while preserving readable legacy organizational/location data.
- Added matrix-filtered child creation and parent selection, immutable machine-code/type presentation, localized edit/reparent previews and conflict handling, explicit dependency-aware deactivation and reactivation, and searchable Room ownership limited to Department/Clinic/Unit.
- Added a batched Room QR lifecycle summary to the existing protected organization-context projection and safe navigation to existing QR administration without changing public references, bindings, lifecycle, survey routes, or duplicate-response behavior.
- Added TR/AR/EN component and API coverage plus isolated PostgreSQL 18.3 regression evidence. No schema migration, role/RBAC change, public Room landing, `FacilityIssue`, bulk creation/generation, Azure deployment, Pilot DB use, or TLS bypass was introduced.

## 2026-08-21 - Room QR R1A.3 context-aware authorization

- Added opt-in `CONTEXT` assignment/deny scope with opaque active physical-context validation and no automatic assignment or role migration.
- Added server-derived immutable snapshot ancestry and primary-owner authorization for response/evaluation and FollowUpCase reads; later Room owner changes do not rewrite historical Department Manager access.
- Preserved `GLOBAL` and exact legacy department/unit/floor/location behavior, structural/ownership/QR mutation permissions, public routes, CSRF, step-up, TLS, and duplicate-response behavior.
- Added additive migration `20260821010000_r1a3_context_authorization`, default-deny malformed-attribution tests, descendant boundary tests, and PostgreSQL 18.3 historical-owner-change regression. Room landing, `FacilityIssue`, bulk QR, and Azure deployment remain pending.

## 2026-08-20 - Room QR R1A.2 ownership and historical response attribution

- Added effective-dated, non-overlapping single-primary Room ownership for active `DEPARTMENT`, `CLINIC`, or `UNIT` contexts, with optimistic Room aggregate concurrency, audited assign/replace/end commands, restrictive deactivation behavior, and no ownership backfill.
- Added normalized one-to-one response context snapshots with ordered physical/legacy/owner nodes, effective revision and ownership references, minimal localized historical identity, database immutability triggers, and atomic capture inside the existing response/answer/duplicate-guard transaction.
- Preserved public QR references/routes/manifests, legacy non-Room submission behavior, nullable snapshots for pre-R1A.2 responses, existing authorization/role visibility, TLS, CSRF, step-up, and duplicate-response semantics.
- Added protected generic organization ownership endpoints, minimal TR/AR/EN/RTL Room-owner administration, additive migration `20260820220000_r1a2_room_ownership_response_snapshot`, and isolated PostgreSQL 18.3 fresh/upgrade tests. `CONTEXT` authorization, Room landing, `FacilityIssue`, and Azure deployment remain pending.

## 2026-08-20 - R1A.1 governed physical hierarchy foundation

- Added `BUILDING` and the finalized new-mutation physical containment matrix with active-ancestor, descendant-deactivation, optimistic-concurrency, and complete cycle protections.
- Added immutable effective-dated governed-context revisions and an additive migration that backfills exactly one current revision from every existing context without rewriting legacy hierarchy, QR bindings, or responses.
- Preserved legacy `UNIT`/`LOCATION` read behavior and existing authorization/public-survey contracts while adding safe typed API errors and localized TR/AR/EN administration support. Room ownership, response snapshots, `CONTEXT` authorization, Room landing, `FacilityIssue`, and deployment remain pending.

## 2026-08-16 - Public submission duplicate prevention

- Kept exact-operation idempotency distinct from a database-backed rolling 24-hour anonymous-browser plus stable-QR-source duplicate window, including concurrency-safe replay/window outcomes across API replicas and public-reference rotation.
- Added a dedicated privacy-minimized HttpOnly public cookie, server-authoritative bootstrap/refresh status, `409`/`DUPLICATE_RESPONSE_WINDOW` plus `Retry-After`, and localized TR/AR/EN already-received states without IP identity or fingerprinting.
- Added validated `PUBLIC_SUBMISSION_COOLDOWN_SECONDS` with an 86,400-second default, additive migration `20260816190000_public_submission_duplicate_guard`, and focused API, Web, config, security, and PostgreSQL coverage without changing historical responses or staff payloads.

## 2026-08-16 - Governed QR administration

- Added additive logical QR removal with atomic bulk administration, lifecycle/version rechecks, per-source audits, ended active bindings, and complete preservation of responses, cases, binding history, and audit history.
- Prevented concurrent operational bindings for the same published survey version and governed context across active, inactive, and suspended QR sources; retired or logically removed sources permit replacement.
- Split QR administration into active and out-of-service sections, added same-page accessible selection/removal controls, human-readable bound survey/context titles with machine-code fallback, and Survey-to-QR reuse of existing operational sources.

## 2026-08-16 - Pilot QR lifecycle and removal stability

- Prevented stale in-flight Survey and QR list/detail reads from overwriting authoritative post-mutation refreshes, and made QR creation await its fresh list result so newly committed sources appear immediately.
- Made the staff API transport accept valid HTTP 204 mutation responses without attempting JSON parsing while preserving strict response validation for JSON endpoints.
- Allowed the privacy-safe `affectedQrSourceCount` audit aggregate so archived-survey removal can atomically retire linked QR sources instead of rolling back during required audit persistence.
- Added Web, HTTP, security, and PostgreSQL regressions for hierarchical context parsing, QR creation visibility, rebind/lifecycle refreshes, removal response contracts, linked-QR retirement, current/historical evaluation separation, and response/follow-up-case preservation.

## 2026-08-16 - Pilot survey contract compatibility

- Restored the established survey-detail web contract after organization-context fields were accidentally required while parsing survey responses, which had turned successful HTTP 200 responses into generic client load failures.
- Added focused client and PostgreSQL regressions for published legacy surveys, pre-hierarchy QR bindings with nullable generic context references, and root Pilot-style localized contexts. No backfill, migration, permission, or Azure deployment was introduced.

- Corrected survey administration UX with separate active/archive sections, archived-only policy-gated permanent-delete affordance, fully localized editor/readiness chrome, responsive grouped question creation, and repeatable TR/AR/EN choice-option cards with a two-option minimum.
- Removed the fixed pilot-template question-count publication blocker; readiness now permits any fully translated, structurally valid survey with at least one question and validates conditional policy only when configured.

## 2026-08-13 - Development CSP compatibility

- Allowed `'unsafe-eval'` in the Next.js web CSP only when the server runs with `NODE_ENV=development`, enabling React development diagnostics while keeping staging and production CSP output unchanged and strict.
- Added environment-specific CSP regressions covering development, staging, production, and preservation of the existing restrictive directives.

## 2026-08-13 - Pilot staff experience modernization

- Replaced the duplicated prototype staff headers and navigation with one responsive, localized staff application shell using the existing Medar hospital logo, clear active navigation, secure-session status, and a mobile drawer.
- Reworked the authenticated landing page into a polished dashboard with localized welcome content and direct Evaluations, Surveys, QR Sources, and Identity Management actions; no new metrics or backend queries were introduced.
- Refined evaluation, survey, QR, and identity-administration presentation through consistent cards, filters, status treatments, empty/error states, spacing, focus behavior, laptop/mobile layouts, and Arabic RTL behavior.
- Preserved the existing authentication, step-up, CSRF, RBAC, survey publication, QR lifecycle, evaluation, and case workflows. No package, migration, Azure resource, or deployment was added.

## 2026-08-11 - Canonical Step-up web redirects

- Corrected the shared staff Step-up POST handoff to build browser-visible failure redirects from the configured canonical `STAFF_WEB_ORIGIN`, never the Next.js container listener address.
- Preserved the CSRF-protected API handoff, approved sensitive-action purposes, safe local return paths, Entra Authentication Context/PKCE flow, and manual retry semantics without replaying mutations.
- Allowed the same-origin Step-up form handoff to navigate to the Microsoft Entra authority under CSP and added an Azure-listener regression covering `HOSTNAME=0.0.0.0` and `PORT=3000`.

## 2026-08-11

- Completed the remaining pilot lifecycle administration: persisted structured-reason/comment designations revalidate cleanly, clean drafts expose protected publication, standalone QR detail supports explicit published-version plus governed-context initial binding, and activation is disabled until binding exists.
- Added step-up-protected, optimistic survey archival using the existing `ARCHIVED` state. Archival preserves published versions, responses, QR bindings, publication records, and audit history; no destructive delete or migration was introduced.
- Completed QR creation step-up UX: the web client now maps `STEP_UP_AUTHENTICATION_REQUIRED` to the established Entra Authentication Context flow, returns safely to QR administration, and requires explicit review and resubmission without automatic mutation replay.
- Documented and surfaced the existing QR contract: `machineCode` creates only an inactive, unbound source; an exact published survey version and governed context must be bound before activation can produce a usable patient QR.
- Added focused regressions for step-up initiation, return-and-retry behavior, no automatic duplicate creation, and the unchanged backend step-up boundary.
- Restored pilot compatibility for the pre-designation conditional-policy request shape: the API now resolves the sole draft single-choice question when the legacy field is absent, while the current web contract explicitly sends and reloads both structured-reason and comment designations.
- Fixed pilot survey administration readiness by persisting explicit structured-reason and conditional-comment question designations, refreshing authoritative draft state during revalidation, and keeping the governed 6-rating/1-choice/1-comment rule deterministic.
- Stabilized 1–5 rating-label ordering across administration parsing, editing, preview, and patient rendering; expanded the single-choice editor for translated option add/edit/remove/reorder workflows; and clarified readiness/version-detail layouts.

## 2026-08-11 — Pilot survey translation persistence correction

- Corrected Survey Admin translation editor state so TR, AR, and EN saves contain only the five visible locale-specific fields and cannot inherit the survey machine code, another locale, or an API error body.
- Made successful draft mutations await the authoritative reload so sequential locale saves use the incremented optimistic-concurrency version; the existing question mutation path is unchanged.
- Added focused web regressions for locale payload isolation, missing-translation initialization, sequential version refresh, and unaffected question persistence.

## 2026-08-10 — Pilot survey workflow completion

- Replaced the staff foundation landing state with a localized dashboard and natural Surveys/Cases navigation.
- Completed the persisted survey workflow from creation through multilingual question editing, real patient-component preview, publication, governed QR binding/activation, canonical public URL display, copy/open actions, and backend-generated QR presentation.
- Added a fail-closed, audited, idempotent first-pilot-staff provisioning CLI for a JIT-created immutable Entra identity when no active assignment exists; no authentication or RBAC bypass was added.
- Added a minimal persisted, localized governed distribution-context catalog, protected read API, operator provisioning command, and additive migration so the normal staff workflow uses human-readable choices instead of pasted UUIDs.
- Added focused web/client/provisioning tests, deterministic OIDC clock injection, and real PostgreSQL integration coverage. No package, Azure resource, secret, or deployment architecture changed.
- Deployment still requires real Entra Authentication Context configuration for the existing step-up-protected publish and QR mutations.

## 2026-08-09 — Phase 5 implementation closure

- Recorded owner acceptance of Phase 5A response capture, Phase 5B low-rating Case/alert foundations, and Phase 5C1 Case operations UI as implementation-complete for the controlled-pilot boundary.
- Recorded the readiness conclusion that no additional first-pilot product feature is required; all-response administration, analytics/reporting, production notification delivery, automated scheduling, contact collection, and integrations remain deferred.
- Set project status to **PHASE 5 IMPLEMENTATION COMPLETE — PILOT DEPLOYMENT APPROVAL NEXT**.
- Preserved DEC-032, hospital privacy/legal/content approval, secured deployment, and target-environment smoke verification as mandatory gates before real patient collection.

## 2026-08-09 — Phase 5C1

- Added localized TR/AR/EN staff Case queue and detail routes with Arabic RTL, bounded API filters, safe operational evidence, and responsive accessible structure.
- Added versioned lifecycle actions using the existing authenticated CSRF mechanism, safe stale/invalid/denied handling, and duplicate-submit prevention.
- Added focused deterministic Case UI/API tests and Phase 5C1 scope/test documentation. Analytics, assignment, notes, exports, delivery integrations, and patient identity/contact remain deferred.
- The project owner approved the Phase 5C1 Admin Case Operations UI after two manual reviews covering TR/AR/EN, Arabic RTL, queue/detail presentation, multi-trigger evidence, safe references, and read-only mutation-denial behavior.
- A successful lifecycle mutation was not manually exercised because the approved demo harness exposes no synthetic session with both `case.read` and `case.update_status`; existing backend, HTTP/RBAC/security, CSRF, concurrency, denial, pending-lockout, stale-conflict, and focused UI coverage remains passing.

## 2026-08-09 — Phase 5B

- Added atomic low-rating follow-up cases, trigger evidence, governed lifecycle/concurrency, scoped Case API, and transactional audit/outbox evidence.
- Added Europe/Istanbul creation-day daily alert batches eligible at 00:05, safe recipient resolution/unresolved handling, and explicit Worker invocation without a production provider or scheduler.
- Completed the authoritative LF-safe Linux gate with 240 unit tests, 37 PostgreSQL integration tests, 17 dedicated Case HTTP/RBAC/security tests, all 8 migrations, coverage, production build, modern Compose validation, dependency audits, and peer checks passing.

All notable governance and architecture-documentation changes are recorded here. Application releases will use a separately approved versioning convention when implementation begins.

## 2026-08-07 - Phase 5A response core implementation

### Added

- Anonymous public response submission with exact rendered-version, QR-source, and binding attribution.
- Typed answers, conditional-comment enforcement, hashed idempotency, retry-safe TR/AR/EN UX, database immutability, migration, tests, and Phase 5 documentation.

### Verification status

- The final LF-safe Node 24 Linux `pnpm check` passes repository-wide formatting, lint, strict typecheck, 218 unit/HTTP/component coverage tests, 36 PostgreSQL integration tests, the production build, schema validation, and Compose validation after all seven migrations were applied to fresh PostgreSQL 18.3.
- The earlier 90-file formatting result was caused by CRLF Windows working-copy materialization, not a Phase 5A formatting defect. No approved Phase 0–4 file was mass-formatted.
- The high-severity GHSA-2v37-7h3g-55p8 / CVE-2026-67213 finding affected transitive `nanoid` 3.3.16 through PostCSS; the production chain was `apps__web > next > postcss > nanoid`.
- A narrow pnpm override now resolves `nanoid` to patched version 3.3.18 without upgrading Next.js, PostCSS, or unrelated dependencies. Full and production high-severity audits, peer checks, frozen installation, and the complete clean Linux gate pass.
- Phase 5A is complete for its approved response-capture and persistence-core scope. Phase 5 project-owner approval and later Phase 5 workstreams remain separate.
- No owner approval, commit, push, PR, merge, production data, contact collection, or deferred case/report/notification functionality is claimed.

## 2026-08-06 - Phase 4 project-owner approval

### Approved

- The project owner explicitly approved the verified Phase 4A, Phase 4B, and Phase 4C1 implementation at commit `aaef2e24e39c11bd68c5968670dc8bbf9900b620`.
- The approval covers survey definition/versioning, publication and QR distribution, protected survey/QR administration, the TR/AR/EN public read-only demonstration with Arabic RTL foundations, and the disabled non-functional submit affordance.
- Project status is **PHASE 4 APPROVED — READY FOR RESPONSE DOMAIN IMPLEMENTATION**.

### Boundaries

- Enabled submission, response/answer persistence, contact/phone handling, response validation, replay/deduplication, low-rating cases, reporting, analytics, alerts, notifications, Worker processing, native-language approval, manual assistive-technology/device acceptance, and separate-phone confirmation remain deferred or pending.
- This approval is not production approval and authorizes no staging or production deployment.

## 2026-08-06 - Phase 4C2 formal review and closure preparation

### Reviewed

- Formally reviewed Phase 4A, Phase 4B, and Phase 4C1 at `aaef2e24e39c11bd68c5968670dc8bbf9900b620` against the approved governance, security, architecture, migration, UX, and scope boundaries.
- Revalidated 202 regular and coverage tests, 34 PostgreSQL integration tests after all six migrations on fresh PostgreSQL 18.3, 32 focused Phase 4C1 tests, the 59-route production build, dependency audits, peer validation, Compose validation, demo smoke, and the combined quality gate.
- Corrected the public UX documentation under the owner decision that permits a localized disabled Phase 4 submit affordance which sends no request and persists no answer.

### Status and boundaries

- Status is **PHASE 4 IMPLEMENTATION COMPLETE — OWNER APPROVAL PENDING**. The final review is evidence for a later explicit owner decision; it is not owner approval and authorizes no merge.
- Enabled submission, response/answer persistence, patient contact, cases, alerts, reporting, notifications, Phase 5 work, staging, Azure configuration, and production deployment remain deferred.

## 2026-08-04 - Phase 4C1 interactive survey and QR UX

### Added

- Protected TR/AR/EN survey list/editor/version and QR list/detail experiences with Arabic RTL, accessible ordering, readiness/publication, lifecycle, rotation, and artifact controls.
- Privacy-safe `/survey/{publicSourceReference}` read-only rendering with browser-only demonstration inputs and no submission path.
- A disposable PostgreSQL 18.3 demo/smoke harness using real APIs, synthetic authorization/session data, CSRF, step-up, and cleanup, plus component/API/harness tests and UX documentation.
- Corrective QR administration UX separates lifecycle from public resolvability, presents safe survey/version/context labels, restricts rebinding choices to authoritative published versions, retains governed context, and loads protected SVG/PNG artifacts through credentialed temporary blob URLs.

### Boundaries

- No dependency, migration, production seed, authentication bypass, patient answer/response/contact, case, report, notification, production content/source, or deployment was added.
- Phase 4 remains in progress and DEC-031 plus all production/pilot gates remain open.

## 2026-08-04 - Phase 4B publication and QR distribution core

### Added

- QR-source identity/lifecycle, effective-dated published-version binding history, constrained context references, public-reference rotation, published-version withdrawal, and transactional audit/outbox evidence.
- Privacy-safe TR/AR/EN public manifests plus authenticated bounded SVG/PNG generation from server-built canonical URLs.
- Exact stable `qrcode` 1.5.4 dependency, typed `PUBLIC_SURVEY_BASE_URL`, additive reviewed migration, domain/HTTP/security/artifact/PostgreSQL tests, and Phase 4B documentation.

### Boundaries

- No patient response, answer, contact, case, report, analytics, notification, Worker job, organization CRUD, final UI, production source/content, secret, real identity, or patient data was added.
- Phase 4 remains in progress; DEC-025, DEC-031, and all production/pilot gates remain open.

## 2026-08-04 - Phase 4A survey definition and versioning core

### Added

- Survey template/version, localized content, rating/free-text/single-choice question, option, rating-label, conditional-policy, and publication persistence with an additive reviewed migration.
- Protected administration APIs with strict DTOs, opaque references, optimistic concurrency, readiness validation, publication step-up, and transactional audit/outbox evidence.
- Domain, HTTP/security, concurrency, immutability, rollback, and PostgreSQL migration coverage plus the Phase 4A governance/review document set.

### Boundaries

- No dependency, seed, QR, public submission, response, case, reporting, notification, Worker job, connector, production resource, real patient data, or production configuration was added.
- DEC-031 native translation/fallback/RTL approval and every other production or pilot gate remain open. This checkpoint is not owner or production approval.

## 2026-08-04 - Phase 3 project-owner approval

### Approved

- The project owner explicitly approved the verified Phase 3A, Phase 3B1, Phase 3B2, Phase 3C1, and Phase 3C2 Identity and Authorization implementation at commit `76a9adeca081b3a7fa77199a5b67f259b4943a33`.
- Fresh isolated PostgreSQL 18.3 revalidation applied all four migrations, confirmed the canonical seed idempotent at 5 roles, 32 permissions, and 52 mappings with no identity records, passed 25 PostgreSQL integration tests, and passed the complete combined quality gate.
- Project status is **PHASE 3 APPROVED — READY FOR SURVEY DOMAIN IMPLEMENTATION**.

### Boundaries

- Production Entra configuration/secrets, Conditional Access and final MFA governance, session/cookie governance, break-glass, mutable canonical role-permission administration, and production deployment remain deferred.
- Survey, QR, response, case, reporting, notification, organization, and department functionality are not included in the Phase 3 approval and remain unimplemented at this checkpoint.

## 2026-08-03 - Phase 3C2 administration UX and Phase 3 closure review

### Added

- Protected TR/AR/EN identity-administration navigation, bounded user list/detail, lifecycle, identity, assignment/scope/period, explicit-deny, doctor-eligibility, effective-access, administrative-session, forced-reauthentication, and self-service-session experiences with Arabic RTL and accessible confirmation/focus states.
- A runtime-validating API client with safe error classification, fresh CSRF for unsafe requests, optimistic-concurrency recovery, last-`SUPER_ADMIN` protection, and a same-origin step-up handoff that never persists or replays mutation payloads.
- Phase 3C2 component/contract/localization/accessibility/security tests and the ten required Phase 3C2/closure documents.

### Verification and status

- Windows and clean `node:24-bookworm` verification pass on Node 24.18.1 and pnpm 11.18.0 with a frozen 735-package install, all four migrations on PostgreSQL 18.3, 158 unit/HTTP/component tests, 25 integration tests, 19 focused Phase 3C2 tests, 50 built routes, 56.37% statement coverage, both audits, peer checks, `pnpm check`, and Compose validation.
- A repeat-run session-hash fixture and a probabilistic auth-tag tampering fixture were made deterministic after the gates exposed them. All disposable resources and the temporary public Norton root export were removed.
- Project status is **PHASE 3 READY FOR OWNER REVIEW — IDENTITY AND AUTHORIZATION IMPLEMENTATION COMPLETE**. No owner or production approval is implied.

### Scope

- No dependency, migration, canonical RBAC mutation, production Conditional Access, break-glass behavior, production secret, real identity, patient data, or survey/QR/response/case/report/notification feature was added.

## 2026-08-03 - Phase 3C1 identity administration backend

### Added

- Backend-authorized, privacy-minimized administration APIs for user and external-identity lifecycle, effective-dated assignments/scopes/periods, explicit denies, independent doctor eligibility, canonical read-only catalogs, effective access, sessions, and forced reauthentication.
- Serializable transactions with bounded conflict retry, optimistic versions, authorization freshness, immediate session invalidation, transactional last-`SUPER_ADMIN` protection, audit/outbox evidence, keyset indexes, and an additive reviewed migration.
- Unit, HTTP, RBAC/security, and PostgreSQL tests plus the eight required Phase 3C1 administration/review documents.

### Verification and status

- Windows and artifact-free Node v24.18.1 Linux gates pass with pnpm 11.18.0, a frozen 735-package install, secure temporary public-root trust, 139 unit/HTTP tests, 25 PostgreSQL integration tests, focused 13 service/HTTP and 8 administration-persistence tests, all four migrations on PostgreSQL 18.3, production build, both dependency audits, peer checks, combined `pnpm check`, and Compose validation.
- Project status is **PHASE 3 IN PROGRESS — IDENTITY ADMINISTRATION BACKEND COMPLETE**. Phase 3 remains incomplete and this is not production deployment approval.

### Scope

- Final Admin UX, mutable canonical role-permission administration, production Conditional Access, break-glass authentication, and survey/QR/response/case/report/notification functionality remain unimplemented. No dependency, production secret, real identity, or patient data was added.

## 2026-08-03 - Phase 3B2 step-up and session freshness

### Added

- Server-started, allowlisted, session/user/identity-bound Entra step-up transactions with PKCE S256, strict provider evidence, account-switch rejection, time-bounded `STEP_UP_VERIFIED`, token/CSRF rotation, fixed absolute expiry, and safe downgrade.
- Authorization/security-stamp freshness, forced reauthentication, ownership-safe self-service session controls, audit/outbox evidence, additive migration, synthetic tests, and TR/AR/EN staff security states.

### Verification and status

- Windows and clean Linux quality/build/dependency gates pass. The clean Linux run used Node v24.18.1, pnpm 11.18.0, secure temporary public-root trust without a TLS bypass, a frozen 735-package install, clean Prisma generation, 126 unit/HTTP/OIDC/web tests, 17 PostgreSQL integration tests, focused security tests, all three migrations on PostgreSQL 18.3, both audits, peer checks, the combined check, Compose validation, and a 34-page localized production build.
- Phase 3B2 is accepted for its approved step-up/session-freshness scope and project status is **PHASE 3 IN PROGRESS — STEP-UP AND SESSION FRESHNESS COMPLETE**. This is not Phase 3 completion or production deployment approval. All disposable verification resources were cleaned, and the verification changed no repository file.

### Scope

- Production Conditional Access/MFA and session-duration governance, final cookie-domain configuration, approved break-glass policy, Admin user/role UI, full interactive session-management UX, mutable role-permission administration, and survey/QR/response/case/report/notification domains remain deferred or unimplemented.

## 2026-08-02 - Phase 3B1 staff authentication and session core

### Added

- Typed single-tenant Microsoft Entra OIDC configuration, PKCE S256 authorization transactions, strict callback/JWKS validation, and immutable-key JIT provisioning without grants.
- Opaque hashed server-side sessions with rotation, expiry, revocation, disabled-user/inactive-link enforcement, synchronizer CSRF, safe authentication APIs, and TR/AR/EN staff UX.
- Additive authentication migration, transactional audit/outbox evidence, synthetic OIDC fixtures, unit/integration/HTTP/security coverage, and governed Phase 3B1 documentation.

### Changed

- Set project status to **PHASE 3 IN PROGRESS — STAFF AUTHENTICATION AND SESSION CORE COMPLETE** only after the complete Windows, PostgreSQL, audit, build, and artifact-free Linux gate passed.

### Scope

- Complete step-up, real Entra/Conditional Access values, Admin user management, and survey, QR, response, case, report, notification, connector, patient-data, and production-resource functionality remain unimplemented. No commit, push, pull request, merge, branch switch, or main change was performed.

## 2026-08-02 - Phase 3A identity and authorization core

### Added

- Additive Prisma identity/authorization/audit schema and reviewed migration.
- Canonical five-role, 32-permission, 52-mapping idempotent seed without users.
- Central default-deny authorization engine, scope/doctor/strength policies, NestJS guard/decorators, and authorization-administration service.
- Transactional append-only audit/outbox persistence and deterministic unit, RBAC, security, and isolated PostgreSQL integration tests.
- Phase 3A model, engine, seed, migration, test-matrix, and review documentation in `docs/phase-3/`.

### Changed

- Set project status to **PHASE 3 IN PROGRESS — AUTHORIZATION CORE COMPLETE** after the Phase 3A acceptance gate.
- Extended non-deploying CI with isolated PostgreSQL migration, repeat seed, and integration tests.

### Scope

- Entra integration and production sessions remain unimplemented. No survey, QR, response, case, report, notification, patient-data, production-secret, or cloud-resource feature was added. No commit, push, pull request, merge, or main-branch change was performed by this task.

## 2026-08-02 - Phase 2 project-owner approval

### Added

- `docs/phase-2/PHASE_2_OWNER_APPROVAL.md` with the formal project-owner approval of the Phase 2A project-setup and implementation-foundation baseline.
- `docs/phase-2/PHASE_2_FINAL_REVIEW.md` with the complete conformance, quality, security, dependency, data-safety, and readiness review.

### Changed

- Set project status to **PHASE 2 APPROVED — READY FOR IDENTITY AND AUTHORIZATION IMPLEMENTATION** while explicitly leaving Identity and Authorization unstarted.
- Reconciled Phase 2 governance and traceability with the verified foundation commit `90f8a2e7c510df6bce589430c9b05412e0903472` on `phase-2/project-setup`.
- Preserved every production/pilot gate, synthetic-data restriction, approved Phase 0/1 decision, and Version 1 exclusion.

### Verification and repository state

- Re-ran frozen installation, formatting, lint, strict typecheck, 32 tests, coverage, builds, Prisma validation/generation, Compose validation, dependency audits, peer checks, consolidated `pnpm check`, PostgreSQL/API/Worker/web runtime smoke checks, secret/data/artifact scans, and Git safety checks.
- This approval task created no commit, push, pull request, merge, branch, migration, dependency change, application code, business feature, production secret, patient data, or production resource. Main remained unchanged.

## 2026-08-02 - Phase 2A monorepo and toolchain foundation

### Added

- Pinned pnpm workspace with Next.js web, NestJS API, non-HTTP NestJS Worker, six private shared packages, strict TypeScript, typed ESLint, Prettier, Vitest coverage, and accessible TR/AR/EN/RTL foundation behavior.
- Model-free Prisma 7 PostgreSQL adapter boundary, PostgreSQL 18 local Compose service, validated environment contracts, safe API health/error/request-ID controls, CI, dependency updates, and developer documentation.
- Generated lockfile and deterministic foundation tests covering web, API, Worker, configuration, localization, security, database readiness, and UI primitives.

### Verification and scope

- Passed formatting, lint, typecheck, 32 tests, coverage, all workspace builds, Prisma validation/generation, Compose validation, PostgreSQL health/connectivity, runtime smoke checks, Git whitespace checks, and dependency audit after patched transitive overrides.
- Implemented no business feature, domain model, migration, production secret, real patient data, cloud resource, or deployment. Phase 2 is in progress, not complete.

### Repository state

- The implementation foundation was committed and pushed on `phase-2/project-setup` as `90f8a2e7c510df6bce589430c9b05412e0903472`. No pull request or merge was created, and main remained unchanged.

## 2026-08-01 - Phase 1 project-owner approval and closure

### Added

- `docs/phase-1/PHASE_1_OWNER_APPROVAL.md` with the formal approval record, reviewed artifacts, remaining gates and Phase 2 entry conditions.
- `docs/phase-1/SRS_TRACEABILITY_RECONCILIATION.md` with the reproducible 171-versus-165 count reconciliation.

### Changed

- Recorded DQ-013, DQ-014 and DQ-015 as project-owner decisions DL-059 through DL-061.
- Confirmed the authoritative SRS contains 171 requirements across 23 families. The reported 165 count was caused by excluding the six `NFR-I18N-*` identifiers through an identifier-matcher defect; both design and UX matrices already mapped all six.
- Set the status to **PHASE 1 APPROVED — READY FOR PROJECT SETUP** while preserving every production/pilot gate, non-blocking asset input, synthetic-data restriction, and post-Version-1 exclusion.

### Repository state

- Documentation/governance changes only. Phase 2 was not started; no application code, manifest, dependency, schema, migration, container, Azure, or CI/CD artifact was created. No commit, push, merge, or main-branch change was performed.

## 2026-08-01 - Phase 1C UX design and final Phase 1 review

### Added

- UX principles, information architecture, role-aware navigation, non-code design-system foundations, and responsive/accessibility/localization contracts.
- Detailed patient, Super Admin, Department Manager, Senior Management, Chief Medical Officer, and Quality/Patient Experience low-fidelity wireframes with unique screen IDs.
- Reusable interaction-state catalog, privacy/scope-safe print and export layouts, UX traceability, Phase 1C review, and combined Phase 1 final review.

### Changed

- Extended Phase 1 traceability and acceptance evidence to cover screens, states, workflows, threats, accessibility, localization, responsive behavior, print and export.
- Added non-blocking owner questions for final visual identity, patient presentation model, and dashboard/report presentation preferences without reopening approved decisions.
- Set Phase 1 to complete pending separate project-owner approval; Phase 2 remains not started.

### Repository state

- Documentation only; no application code, manifests, dependencies, schema, migrations, runtime/deployment/CI resources, commit, merge, or push.

## 2026-08-01 - Phase 1B security and workflow design

### Added

- Detailed sequence/workflow catalog covering 105 public, administration, identity, case, sensitive-data, reporting, Worker, audit, and outbox workflows.
- Formal STRIDE, privacy, abuse, authorization, and data-scope threat model with assets, trust boundaries, controls, residual risk, and verification.
- Identity/session, public abuse prevention, data protection/cryptography, audit/monitoring, background-job/delivery, failure/recovery, security-test, and Phase 1B review artifacts.

### Changed

- Extended Phase 1 traceability with workflow, threat/control, security-document, and planned-test mappings.
- Expanded design questions and objective Phase 1B acceptance evidence without closing production decisions.
- Marked security and workflow design complete while keeping Phase 1 incomplete pending Phase 1C.

### Repository state

- Documentation only; no application code, manifests, dependencies, schema, migrations, runtime/deployment/CI resources, commit, merge, or push.

## 2026-08-01 - Phase 1A system design foundations

### Added

- `docs/phase-1/` with system context/container/trust diagrams, domain model, bounded logical ERDs, module contracts, logical API contracts, integration/outbox design, data classification, design traceability, open design questions, and Phase 1 acceptance checks.

### Changed

- Marked Phase 1 in progress without declaring it complete.
- Linked the primary traceability and architecture audit to the Phase 1A design baseline.
- Preserved all approved Phase 0 decisions, production/pilot gates, and Version 1 exclusions.

### Repository state

- Added documentation only: no application code, package/dependency manifests, Prisma schema/migrations, containers, Azure/CI/CD artifacts, dependency installation, commit, or push.

## 2026-08-01 - Phase 0 approval and SRS Version 1

### Added

- `docs/phase-0/AUTHORIZATION_MODEL_V1.md`.
- `docs/phase-0/CASE_LIFECYCLE_V1.md`.
- `docs/phase-0/METRIC_DICTIONARY_V1.md`.
- `docs/phase-0/PRIVACY_LOGICAL_BASELINE.md`.
- `docs/phase-0/AUDIT_EVENT_CONTRACT_V1.md`.

### Changed

- Recorded the final 15 project-owner coding-blocker approvals as DL-044 through DL-058.
- Finalized and renamed the former SRS Version 1 draft to `docs/phase-0/SRS_V1.md`.
- Approved the Version 1 RBAC/scope/assignment, survey/QR, case, contact/privacy, metric, identity, and audit logical contracts.
- Reconciled QR assignment/history under DEC-010 with entropy/collision and abuse parameters under production decision DEC-025.
- Updated Phase 0 governance, traceability, acceptance, status, and architecture-audit documents.
- Marked Phase 0 approved and ready for system design without starting Phase 1.

### Open gates and repository state

- Kept DEC-017 through DEC-021, DEC-023, DEC-025 through DEC-032 open for production/pilot approval.
- Preserved all Version 1 exclusions and the synthetic-data-only privacy restriction.
- Added no application code, dependencies, manifests, packages, migrations, containers, Azure resources, or CI/CD resources.
- Made no Git commit.

## 2026-08-01 - Owner decision consolidation and SRS draft

### Added

- `docs/phase-0/OWNER_DECISION_PACKET.md` with 33 canonical decisions, impacts, recommendations, gates, exact answer formats, and legacy-question mapping.
- The initial SRS Version 1 draft (now finalized as `docs/phase-0/SRS_V1.md`) with formal functional, security, privacy, audit, internationalization, accessibility, performance, integration, and exclusion requirements.

### Changed

- Recorded all 32 supplied project-owner decisions in `docs/DECISION_LOG.md`.
- Normalized the canonical staff roles and proposed granular permission taxonomy.
- Reconciled the approved no-sign-in patient flow, three languages, fixed <=3 low-rating rule, immutable survey versions, QR-source model, doctor-data restriction, reporting/export scope, and Version 1 exclusions across Phase 0 documents.
- Converted the original 33-question register into a traceability map to canonical decisions and separated coding blockers from production/pilot gates.

### Repository state

- Added no application code, dependency manifests, packages, scaffolding, cloud resources, or CI/CD resources.
- Preserved the primary source DOCX unchanged.

## 2026-08-01 — Phase 0 documentation baseline

### Added

- Root repository governance instructions in `AGENTS.md`.
- Faithful Markdown transcription of the primary architecture DOCX.
- Architecture audit with source/recommendation/decision classification.
- Phase 0 scope, roles, RBAC, survey, reporting, security, retention, and acceptance-criteria drafts.
- Open-question register, decision log, traceability matrix, project status, and ADR guidance.

### Repository state

- Initialized Git.
- Added no application code, application directories, dependency manifests, packages, containers, or Azure resources.

### Source preservation

- Primary DOCX retained unchanged.
- SHA-256: `950EA072969C72A87FA8E192955B28B5CBC10C8A382B54DAB66F36C9359EB333`.
# 2026-08-15

- Added archived-only governed survey removal with atomic QR retirement, audit evidence, preserved responses/cases, and separate authorized historical evaluations.
- Added hierarchical localized hospital organization contexts, administration UI/API, generic QR context bindings, provisioning support, and an additive Prisma migration.
