# Requirements Traceability Matrix

## Use and classification

This matrix maps major source requirements to planning boundaries and verification categories. Phase 1A logical module names are approved design labels, not source-code package names. Detailed SRS-to-domain/entity/module/API/control/test mapping is maintained in `docs/phase-1/DESIGN_TRACEABILITY_MATRIX.md`.

The authoritative SRS inventory is **171 requirements across 23 families**. Both `DESIGN_TRACEABILITY_MATRIX.md` and `UX_TRACEABILITY_MATRIX.md` disposition all 171 with zero missing, extra or duplicate IDs. The prior 165/22-family report resulted from a matcher that failed to recognize the digit-bearing `NFR-I18N` family; see `docs/phase-1/SRS_TRACEABILITY_RECONCILIATION.md`.

## Phase 5 implementation closure traceability

| Concern | Closure evidence |
| --- | --- |
| Anonymous submission, conditional validation, immutability, attribution, and idempotency | Phase 5A implementation, dedicated public-response CSRF exemption with active QR/published-version enforcement, migration, tests, and `PHASE_5A_REVIEW_REPORT.md` |
| Low-rating Case creation, priority, lifecycle, scope/RBAC, audit/outbox, and alert foundation | Phase 5B implementation, migration, tests, and `PHASE_5B_REVIEW_REPORT.md` |
| Case queue/detail/filters/lifecycle UX, TR/AR/EN, RTL, and safe authorization handling | Phase 5C1 implementation, `PHASE_5C1_TEST_MATRIX.md`, and `PHASE_5C1_ADMIN_CASE_UI.md` |
| Controlled-pilot implementation closure and deferred scope | `docs/phase-5/PHASE_5_IMPLEMENTATION_CLOSURE.md` |
| Real-data and deployment gates | DEC-032, privacy/legal/content approval, secured deployment, and target-environment smoke remain required |

## Phase 5A implementation traceability

| Requirement | Phase 5A evidence |
| --- | --- |
| `FR-RESP-001`-`FR-RESP-006` | response endpoint/service, typed repository transaction, migration constraints, integration tests |
| `FR-LOW-001`-`FR-LOW-005` | immutable conditional policy and tests for ratings 1–5 and missing/short/valid comments |
| `FR-QR-004`-`FR-QR-010`, `FR-SURVEY-006` | server-derived source/binding/version, rendered-version precondition, attribution guard |
| `SEC-DATA-013`-`SEC-DATA-016` | strict input/body bounds, no contact/IP/user-agent/metadata, opaque acknowledgement |
| Replay/failure workflows | hashed UUID-v4 key, canonical digest, unique constraint, serializable transaction, concurrent test |
| UX/i18n | TR/AR/EN states, Arabic RTL, double-submit prevention, retry key retention, success clearing |

## Phase 4C2 closure traceability

| Review concern | Closure evidence |
| --- | --- |
| Exact implementation baseline and Git integrity | `docs/phase-4/PHASE_4_FINAL_REVIEW.md`; commit `aaef2e24e39c11bd68c5968670dc8bbf9900b620` |
| Survey definition, readiness, publication, and immutability | Phase 4A implementation/tests, six-migration verification, and final-review sections 4-7 |
| QR lifecycle, binding history, artifacts, and public resolution | Phase 4B implementation/tests, migration constraints, and final-review sections 8-11 |
| Staff/public UX, TR/AR/EN, RTL, accessibility foundations | Phase 4C1 tests and final-review sections 9-14; manual/native approval remains explicitly pending |
| Disabled Phase 4 submit affordance and deferred submission | Owner decision of 2026-08-06, `PUBLIC_SURVEY_READ_ONLY_UX.md`, public component test, and final-review Phase 5 boundary |
| Security, authorization, CSRF, step-up, privacy, and module boundaries | HTTP/security tests, static scans, integration tests, and final-review sections 15-18 |
| Owner decision gate | Closed by `docs/phase-4/PHASE_4_OWNER_APPROVAL.md` on 2026-08-06 at the reviewed implementation commit; production and deferred evidence gates remain open |

## Phase 4B implementation traceability

| Requirement | Phase 4B evidence |
| --- | --- |
| `FR-QR-001`-`FR-QR-003` | opaque public reference generator, canonical URL builder, public resolver |
| `FR-QR-004`-`FR-QR-007` | separate `QrSource` and `QrSourceBinding` to exact survey version/context |
| Room QR R1A foundation, R1B administration, and R2 public landing (implemented; R3 pending) | `GovernedContextType.BUILDING`, physical parent matrix, `GovernedContextRevision`, `ContextOwnershipAssignment`, `SurveyResponseContextSnapshot`/node, `CONTEXT` authorization, protected Organization/Locations administration, and the anonymous privacy-safe `/p/:publicSourceReference` Room landing plus `/api/v1/public/service-points/:publicSourceReference`; the unchanged Survey flow is reused and Facility Issue remains explicitly unavailable with no persistence/submission |
| `FR-QR-008`-`FR-QR-011` | protected lifecycle, effective history, rotation, generic unavailability, audit/outbox |
| `FR-SURVEY-006`, `FR-SURVEY-LC-005`-`007` | withdrawal boundary and immutable localized published manifest |
| `SEC-DATA-001`, `SEC-DATA-013`-`016` | strict DTO/reference/locale/artifact validation and privacy-safe URLs/responses |
| `SEC-AUDIT-001`-`006` | transactional QR/publication audit and integration-outbox evidence |

## Phase 4C1 implementation traceability

| Requirement | Phase 4C1 evidence |
| --- | --- |
| `R-002`, `R-015`-`R-019` | localized staff routes, editor/version UX, QR administration, public read-only resolver page |
| `R-032` | real session/CSRF/step-up API client, safe error states, strict parsing, no frontend authorization trust |
| `R-043` | public no-sign-in read-only demonstration boundary; response submission remains deferred |
| `R-044` | TR/AR/EN rendering and Arabic RTL component/build coverage; DEC-031 remains open |
| `R-047`, `R-050` | conditional-comment visualization and effective QR binding/rotation UX; response enforcement remains deferred |
| `FR-QR-004`-`FR-QR-011`, `R-015` | corrective current-binding availability, safe immutable history labels, published-only version selection, context-retaining rebind, and protected artifact preview/download UX |

Status values:

- **Baseline documented**: represented in the documentation baseline; no code exists.
- **Decision required**: source requirement exists but implementation semantics are unresolved.
- **Deferred by scope**: explicitly outside Version 1.

| Req ID | Major requirement | Source section | Planned module/boundary | Planned test category | Phase | Current status |
| --- | --- | --- | --- | --- | --- | --- |
| R-001 | Modular Monolith; no initial Microservices | §1 | Platform architecture | Architecture/conformance | 1–2 | Phase 2A foundation implemented; no business modules |
| R-002 | Next.js patient and shared staff web application | §2.1, §3 | `apps/web` | Build, unit, accessibility foundation | 2, 4–8 | Phase 2A App Router/localization foundation implemented; patient/staff features pending |
| R-003 | Modular standalone NestJS API | §2.2 | `apps/api` | Integration, architecture | 2 | Phase 2A API composition/health/security foundation implemented |
| R-004 | PostgreSQL with Prisma and separate environment databases | §2.3 | `packages/database`, `prisma/`, `infrastructure/local` | Schema, readiness, local connectivity | 2–3 | Phase 3A additive identity/authorization/audit migration implemented and isolated-database verified |
| R-005 | Separate Worker for scheduled reports/notifications | §1, §9 | `apps/worker` | Unit, lifecycle, future job E2E | 2, 9 | Phase 2A non-HTTP application context implemented; jobs intentionally absent |
| R-006 | Azure target services and private database networking | §2.4, §13, §17 Phase 11 | Cloud platform | Security, deployment, restore | 10–11 | Decision required |
| R-007 | Single dashboard changes menus/data by permission | §3 | Staff web + access policy | E2E, authorization | 3, 7–8 | Phase 3C2 shared staff administration navigation implemented; later business menus remain phase-scoped |
| R-008 | `SUPER_ADMIN` global system-management capabilities | §3; owner item 9 | `packages/security`, API authorization/admin | Unit, integration, E2E | 3–4 | Phase 3A canonical restrictions, Phase 3C1 backend administration/last-admin protection, and Phase 3C2 administration UX implemented |
| R-009 | General Manager read-only global reporting | §3 | Access policy/reporting | Authorization integration, E2E | 3, 8 | Phase 3A canonical permission policy implemented; reporting pending |
| R-010 | CMO doctor-related scoped access | §3 | Access policy/cases | Authorization integration, E2E | 3, 8 | Phase 3A role plus independent doctor-eligibility policy implemented; domain endpoints pending |
| R-011 | Department Manager assigned-scope access | §3–4 | API authorization | Negative authorization, E2E | 3, 7 | Phase 3A same-assignment scope enforcement implemented and tested |
| R-012 | Quality/Patient Experience scoped follow-up; no doctor details | §3 | API authorization | Negative authorization, E2E | 3, 7–9 | Phase 3A canonical restriction and negative doctor-data tests implemented |
| R-013 | Backend RBAC plus row/data-scope authorization | §4 | `apps/api/src/authorization` | Unit, integration, security | 3 | Phase 3A central default-deny engine/guard, Phase 3C1 protected administration API, and Phase 3C2 non-authoritative presentation boundary implemented |
| R-014 | Unauthorized access attempts are rejected and logged | §4, §14 | API authorization/audit | Integration, security | 3, 10 | Phase 3A denial decisions plus Phase 3C1 conflict/last-admin/administration audit-outbox evidence implemented |
| R-015 | Opaque QR code resolves template and location | §5 | QR sources/public survey | Unit, integration, E2E, security | 4–5 | Baseline documented |
| R-016 | Reusable template with multiple location QR sources | §5 | QR sources/surveys | Integration, E2E | 4–5 | Baseline documented |
| R-017 | Survey definition, translations, ordering, thresholds, message | §6 | Surveys/content | Unit, integration, E2E | 4–5 | Phase 4A definition/readiness/publication implemented; pilot editor supports TR/AR/EN dynamic options (minimum two), separated active/archive administration, and publication of any structurally valid survey with at least one question; production content gate DEC-031 remains open |
| R-018 | Rating and free-text initial question types | §6 | Surveys/responses | Unit, E2E | 4–6 | Phase 4A rating/free-text plus approved versioned single-choice definition implemented; response handling pending |
| R-019 | Immutable published versions and exact response linkage | §6 | Surveys/responses | Unit, database integration, E2E | 4–6 | Phase 4A version lifecycle and database immutability implemented; exact response linkage awaits response domain |
| R-020 | Any rating <=3 makes a reason mandatory with client/backend validation | §7; owner items 5-6 | Survey validation | Unit, API integration, E2E | 5 | Baseline documented: DEC-008 |
| R-021 | Any rating <=3 creates one case and maps lowest 3/2/1 to Medium/High/Critical | §8; owner items 7, 21 | Responses/cases | Unit, transaction integration, E2E | 6 | Phase 5B atomic case creation complete; concurrency, replay, and advisory-lock regression verified in PostgreSQL integration |
| R-022 | Case fields, approved state machine, assignment, notes, append-only activity | §8 | Cases/case activity | Unit, database integration, E2E | 6–7 | Phase 5B lifecycle/activity core and Phase 5C1 localized staff queue/detail/lifecycle UI complete; assignment and notes remain unavailable pending separately approved backend commands |
| R-023 | Immediate in-app indicator and scheduled digest, no patient data in email | §9 | Notifications/worker | Unit, integration, E2E, privacy | 7, 9 | Phase 5B privacy-safe daily batch foundation complete and verified; production delivery remains deferred |
| R-024 | Daily report measures | §10 | Reporting | Unit, aggregate integration, E2E | 9 | Metric baseline documented: DEC-014; delivery gates open |
| R-025 | Monthly report measures and prior-month comparison | §10 | Reporting | Unit, aggregate integration, E2E | 8–9 | Metric baseline documented: DEC-014/015; delivery gates open |
| R-026 | Senior-management KPIs, trends, heatmap | §10 | Reporting/staff web | Unit, integration, E2E | 8 | Metric baseline documented: DEC-014 |
| R-027 | Do not calculate true response rate before denominator integration | §10, §18 | Reporting | Unit, UI E2E | Version 1 | Baseline documented |
| R-028 | Production staff auth through Entra ID and secure session | §11 | `apps/api/src/authentication`, authentication persistence/security packages | Unit, integration, OIDC, HTTP/E2E, security | 3 | Phase 3B1 OIDC/JIT/server-session core implemented and verified with synthetic fixtures; production tenant/CA/settings remain DEC-017 |
| R-029 | Step-up MFA for source-listed sensitive operations | §11 | Identity/access policy | Integration, E2E, security | 3, 10 | Phase 3B2 `STEP_UP_VERIFIED` protocol implemented and verified with synthetic provider evidence; production Conditional Access/MFA policy remains DEC-017 |
| R-030 | Application-level phone encryption, Key Vault, mask, audit decryption | §12 | Sensitive data/key adapter/audit | Unit, integration, security | 6, 10 | Logical baseline DEC-013; production key gate DEC-023 |
| R-031 | HTTPS, HSTS, Front Door/WAF, private DB, restricted API/CORS | §13 | Cloud/perimeter/API | Security, deployment | 10–11 | Decision required |
| R-032 | CSP, CSRF, secure cookies, validation, safe errors, request limits | §13 | Web/API security | Unit, integration, E2E, security | 5, 10 | Phase 3B1/3C1 synchronizer CSRF, strict DTO validation, safe errors, cookies, headers and limits plus Phase 3C2 typed client/CSP/API-origin boundary implemented; later public-feature and production controls remain gated |
| R-033 | Multi-signal survey-abuse and duplicate protection | §13 | Public survey/abuse | Unit, integration, security/load | 5 | Decision required |
| R-034 | Separate audit and technical logging with Azure telemetry | §14 | Audit/observability | Integration, security, operational | 3, 9–11 | Phase 3A append-only audit/outbox persistence and Phase 3C1 transactional administration events implemented; Azure operations remain open |
| R-035 | Integration outbox for future connectors | §15 | Integration outbox | Transaction integration, contract | 6/future | Baseline documented |
| R-036 | pnpm monorepo separates web, API, and Worker | §16 | Root workspace, `apps/`, `packages/` | Build/conformance | 2 | Phase 2A implemented and verified |
| R-037 | Phase 0–12 implementation sequence | §17 | Governance/delivery | Gate review | 0–12 | Baseline documented |
| R-038 | Pilot scope and monitored outcomes | §17 Phase 12 | Pilot/operations | Pilot acceptance | 12 | Decision required |
| R-039 | HIS integration deferred | §18 | Future connector | Contract/integration (future) | Future | Deferred by scope |
| R-040 | Named-physician evaluation deferred | §18 | Surveys/reporting | Authorization/privacy (future) | Future | Deferred by scope |
| R-041 | SMS/WhatsApp, mobile app, AI analysis, Power BI deferred | §18 | Future capabilities | To be defined | Future | Deferred by scope |
| R-042 | Microservices deferred | §18 | Platform architecture | Architecture/conformance | Future | Deferred by scope |
| R-043 | No-sign-in QR patient workflow with optional contact request | Owner item 2; §17 Phase 5 | Public survey | E2E, privacy, accessibility | 5 | Baseline documented |
| R-044 | Turkish, Arabic, and English from launch; Arabic RTL; browser detection deferred | Owner items 3-4; §§2.1, 6-7 | `packages/localization`, `apps/web` | Unit, build, accessibility foundation | 4-5 | Phase 3C2 administration strings/routes and Arabic RTL implemented and built; final native content/accessibility approval remains DEC-031 |
| R-045 | Normal patient survey completes in approximately one minute | Owner item 1 | Public survey | Performance/usability/pilot | 5, 12 | Baseline documented |
| R-046 | Daily/monthly reports plus printing, Excel, and PDF export | Owner item 24; §§10, 17 | Reporting/exports | Unit, integration, E2E | 7-9 | Metrics approved DEC-014; production export/artifact gates DEC-020/030 |
| R-047 | Patient-facing versioned structured dissatisfaction reason plus mandatory free text; no AI | DEC-015 | Surveys/responses/reporting | Unit, integration, E2E | 4-9 | Phase 4A structured reason, `Other`, free-text target and readiness implemented; pilot policy mutation persists and reloads both designations with bounded legacy compatibility; patient submission enforcement pending |
| R-048 | Explicit versioned contact consent, E.164 encrypted phone, withdrawal workflow | DEC-013/022 | Responses/cases/privacy | Unit, integration, security, E2E | 5-10 | Logical baseline; production retention/legal validation open |
| R-049 | Transactional append/outbox audit envelope and prohibited payloads | DEC-024 | Audit/outbox | Transaction integration, security | 3-10 | Logical baseline; production audit operations open |
| R-050 | Effective-dated QR history and immutable submission context; entropy under DEC-025 | DEC-004/010/025 | QR/organization/responses | Unit, integration, E2E, security | 4-5 | Logical baseline; production entropy open |

## SRS Version 1 cross-reference

| Traceability range | SRS requirement families |
| --- | --- |
| R-001-R-007, R-036-R-037, R-042 | `FR-SCOPE-*`, `FR-UI-*`, `FR-EXCL-010` |
| R-008-R-013 | `FR-ACTOR-*`, `SEC-AUTH-*` |
| R-014, R-029-R-034 | `SEC-AUTH-*`, `SEC-DATA-*`, `SEC-AUDIT-*`, `NFR-OPS-*` |
| R-015-R-019 | `FR-SURVEY-*`, `FR-SURVEY-LC-*`, `FR-QR-*`, `FR-RESP-*` |
| R-020-R-023 | `FR-LOW-*`, `FR-CASE-*`, `FR-NOTIFY-*` |
| R-024-R-027, R-046 | `FR-REPORT-*`, `FR-NOTIFY-*` |
| R-028-R-033 | `SEC-AUTH-*`, `SEC-DATA-*` |
| R-035, R-039 | `FR-INT-*`, `FR-EXCL-001` |
| R-038, R-043-R-045 | `FR-PATIENT-*`, `NFR-I18N-*`, `NFR-ACCESS-*`, `NFR-PERF-*` |
| R-040-R-041 | `FR-EXCL-*` |
| R-047 through R-050 | `FR-SURVEY-003`, `FR-LOW-009`, `FR-REPORT-006`, `FR-PATIENT-008`, `SEC-DATA-*`, `SEC-AUDIT-*`, `FR-ORG-*`, `FR-QR-*`, `FR-RESP-003` |

## Maintenance rule

When implementation begins, replace planning labels with approved module paths, link tests/migrations/ADRs, and update status without removing the original source-section reference.

## Phase 1A design evidence

| Traceability concern | Phase 1A artifacts |
| --- | --- |
| Architecture and trust boundaries | `docs/phase-1/SYSTEM_CONTEXT_AND_CONTAINERS.md` |
| Domain ownership and invariants | `docs/phase-1/DOMAIN_MODEL_V1.md` |
| Logical relational constraints | `docs/phase-1/DATABASE_ERD_V1.md` |
| Modular-monolith ownership/dependencies | `docs/phase-1/MODULE_BOUNDARIES_V1.md` |
| Public, staff, Worker, and future API boundaries | `docs/phase-1/API_BOUNDARIES_V1.md` |
| Outbox/event/future integration contracts | `docs/phase-1/INTEGRATION_ARCHITECTURE_V1.md` |
| Data handling and privacy controls | `docs/phase-1/DATA_CLASSIFICATION_V1.md` |
| Complete SRS family coverage and planned tests | `docs/phase-1/DESIGN_TRACEABILITY_MATRIX.md` |

Phase 1A status is **design documented, not implemented**. No new blocker before Phase 2 was introduced; production decisions remain open exactly as recorded in `docs/OPEN_QUESTIONS.md`.

## Phase 1B security and workflow evidence

| Concern | Phase 1B artifacts |
| --- | --- |
| Detailed public/staff/case/data/report/audit behavior | `docs/phase-1/WORKFLOW_SEQUENCE_DESIGN_V1.md` |
| STRIDE/privacy/abuse/authorization risks and controls | `docs/phase-1/THREAT_MODEL_V1.md` |
| Entra, JIT, session, policy order, revocation, step-up | `docs/phase-1/IDENTITY_AND_SESSION_SECURITY_V1.md` |
| Public survey abuse/rate/duplicate/CAPTCHA design | `docs/phase-1/PUBLIC_SURVEY_ABUSE_PREVENTION_V1.md` |
| Phone/data/report/export/backup/environment protection | `docs/phase-1/DATA_PROTECTION_AND_CRYPTOGRAPHY_V1.md` |
| Audit/activity/telemetry/alert/outbox separation | `docs/phase-1/AUDIT_AND_MONITORING_DESIGN_V1.md` |
| Scheduling, leases, snapshots, artifacts, delivery/restart | `docs/phase-1/BACKGROUND_JOBS_AND_DELIVERY_V1.md` |
| Forty consistency and recovery scenarios | `docs/phase-1/FAILURE_AND_RECOVERY_SCENARIOS_V1.md` |
| Planned requirement/threat/workflow security evidence | `docs/phase-1/SECURITY_TEST_STRATEGY_V1.md` |

The complete crosswalk remains in `docs/phase-1/DESIGN_TRACEABILITY_MATRIX.md`. Phase 1B is design-only; tests and controls are planned, not implemented. At the Phase 1B checkpoint, Phase 1 correctly remained incomplete pending Phase 1C and owner approval; both gates are now complete.

## Phase 1C UX and interface evidence

| Concern | Phase 1C artifacts |
| --- | --- |
| UX rules, IA and navigation | `UX_PRINCIPLES_V1.md`, `INFORMATION_ARCHITECTURE_V1.md`, `NAVIGATION_AND_ROLE_VIEWS_V1.md` |
| Component/design baseline | `DESIGN_SYSTEM_FOUNDATIONS_V1.md` |
| Patient and staff role views | `PATIENT_MOBILE_WIREFRAMES_V1.md` and five staff-role wireframe documents |
| Responsive/accessibility/localization | `RESPONSIVE_BEHAVIOR_V1.md`, `ACCESSIBILITY_AND_LOCALIZATION_V1.md` |
| Interaction/error/security states | `INTERACTION_AND_STATE_CATALOG_V1.md` |
| Print/export/artifact presentation | `PRINT_AND_EXPORT_LAYOUTS_V1.md` |
| Requirement-to-UX coverage | `UX_TRACEABILITY_MATRIX.md` |
| Phase reviews | `PHASE_1C_REVIEW_REPORT.md`, `PHASE_1_FINAL_REVIEW.md` |

Phase 1C maps patient, dashboard, authorization, accessibility, localization, reporting, export, sensitive-data, case, survey and QR interactions to real SRS, API, workflow, threat, state and planned-test identifiers. DQ-013 through DQ-015 are approved as DL-059 through DL-061. Phase 1 is approved; Phase 2A now supplies only the implementation-foundation evidence listed below.

## Phase 2A implementation evidence

| Concern | Evidence |
| --- | --- |
| Modular Monolith/workspace boundaries | `pnpm-workspace.yaml`, `apps/`, `packages/`, typed ESLint boundary rules |
| Next.js/localization/accessibility | `apps/web`, `packages/localization`, `packages/ui`, web foundation tests and production build |
| API composition/security/health | `apps/api`, `packages/config`, `packages/security`, in-memory API integration tests |
| Worker composition/lifecycle | `apps/worker`, injected `DatabasePort`, Worker bootstrap/shutdown tests |
| PostgreSQL/Prisma boundary | `prisma/schema.prisma`, `prisma.config.ts`, `packages/database`, local Compose connectivity evidence |
| Quality and supply chain | `pnpm-lock.yaml`, strict configs, Vitest coverage, `.github/workflows/ci.yml`, zero-known-vulnerability audit |
| Formal Phase 2 review and approval | `docs/phase-2/PHASE_2_FINAL_REVIEW.md`, `docs/phase-2/PHASE_2_OWNER_APPROVAL.md`; approved implementation commit `90f8a2e7c510df6bce589430c9b05412e0903472` |

Phase 2 is approved for project setup and implementation foundations only. Phase 2A contained no business implementation; identity and authorization had not started at its approval checkpoint. Phase 3 evidence is recorded below. Survey, QR, patient-response, case, reporting, notification, integration, privacy-production, Azure, and pilot controls remain unchanged, and synthetic data remains mandatory.

## Room QR R1A.3 context authorization evidence

| Requirement | Implementation and evidence |
| --- | --- |
| Opt-in governed context scope without migration | `ScopeType.CONTEXT`, opaque active physical-context validation, and additive `20260821010000_r1a3_context_authorization`; no assignment rows created |
| Immutable historical owner authorization | `snapshot-authorization.ts`, response/case repositories, and PostgreSQL owner-reassignment regression use `PRIMARY_OWNER` snapshot nodes rather than current ownership |
| Physical descendant authorization | Explicit `CONTEXT` assignments match server-derived snapshot ancestry; sibling/ancestor escalation/unrelated-context unit tests deny |

## Room QR R1B administration evidence

| Requirement | Implementation and evidence |
| --- | --- |
| Responsive physical hierarchy | `organization-manager.tsx` and `globals.css`: collapsed accessible Hospital/Building/Floor/Room/Service Point tree, desktop split view, mobile drill-in |
| Physical vs organizational semantics | Separate physical path and Room-only owner panels; owner search is limited to active Department/Clinic/Unit contexts |
| Safe context commands | Matrix-filtered create/parent choices, immutable type/machine code, old/new reparent path, optimistic version, localized typed conflicts, explicit deactivate/reactivate |
| QR visibility without lifecycle change | Existing protected list projection batches current binding/source status and exposes only administration references; existing QR detail navigation performs no QR mutation |
| Authorization and privacy | Existing `department.manage`, global scope, backend guards, DTO/CSRF/audit/outbox boundaries unchanged; API test confirms no raw database IDs |
| Localization and accessibility | TR/AR/EN component coverage, established Arabic RTL shell, tree keyboard tests, textual status, focus, semantic/labeled controls |
| Legacy compatibility | Snapshot-null rows continue exact department/unit/floor/location binding predicates; legacy `FLOOR` is not reinterpreted as `CONTEXT` |
| Deny by default | Unsupported schema, malformed sequence/role chain, ambiguous owner, inactive/invalid target, and missing safe attribution deny |

## Phase 3B1 authentication/session evidence

| Concern | Evidence |
| --- | --- |
| Typed single-tenant Entra configuration and fail-fast production rules | `packages/config/src/environments.ts` and tests; `.env.example`; `docs/phase-3/ENTRA_OIDC_FOUNDATION.md` |
| PKCE transaction and strict callback validation | `apps/api/src/authentication/oidc.client.ts`, `authentication.service.ts`, synthetic OIDC/JWKS and service tests |
| Immutable-identity JIT with no assignments | `packages/database/src/authentication.repository.ts`, integration tests, `docs/phase-3/JIT_PROVISIONING.md` |
| Hashed opaque server sessions, rotation/revocation, user/link recheck | authentication middleware/service/repository and `docs/phase-3/SESSION_SECURITY_MODEL.md` |
| CSRF and safe HTTP/browser boundaries | `csrf.guard.ts`, authentication controller/cookie helpers, HTTP/E2E and web tests |
| Authentication audit/outbox atomicity | database repository/integration tests and approved Phase 3A audit foundation |
| Additive persistence | `prisma/migrations/20260802190000_phase_3b1_authentication_sessions/`, `docs/phase-3/MIGRATION_3B1_REVIEW.md` |

At the Phase 3B1 checkpoint, the synthetic-tested implementation core was not production Entra approval and complete step-up remained unimplemented. Real tenant/secret/Conditional Access values, Admin user management, and all unrelated business modules remain unimplemented.

## Phase 3B2 step-up/session-freshness evidence

| Concern | Evidence |
| --- | --- |
| Server-started, purpose-allowlisted, session/user/identity-bound PKCE step-up | authentication controller/service/repository; `STEP_UP_AUTHENTICATION.md` |
| Strict provider evidence and account-switch rejection | `oidc.client.ts`, synthetic OIDC tests, service account-match tests |
| Time-bounded elevation, fixed absolute expiry, token/CSRF rotation and downgrade | session service/repository unit and PostgreSQL tests |
| Authorization/security-stamp freshness and immediate user/link checks | schema, middleware, authorization repository and `AUTHORIZATION_FRESHNESS.md` |
| Forced reauthentication and server-side revocation | `session-administration.service.ts`, repository transaction, tests |
| Ownership-safe privacy-minimized self-service session APIs | HTTP tests and `SELF_SERVICE_SESSION_MANAGEMENT.md` |
| Transactional safe audit/outbox evidence | authentication/authorization repositories and integration tests |
| Additive reviewed persistence | `20260803120000_phase_3b2_step_up_session_freshness`, `MIGRATION_3B2_REVIEW.md` |

This implementation does not close DEC-017, configure production Conditional Access, or implement break-glass/Admin UX/unrelated business functionality.

## Phase 3 approval evidence

| Concern | Evidence |
| --- | --- |
| Phase 3A authorization core | Central policy/guard, persistence, canonical seed, migration, unit and PostgreSQL tests |
| Phase 3B1 Entra/JIT/session core | Authentication module, strict synthetic OIDC tests, session repository, migration and HTTP/PostgreSQL tests |
| Phase 3B2 step-up and freshness | Bound step-up transactions, session rotation/downgrade, freshness/revocation controls and tests |
| Phase 3C1 administration backend | Authorized administration API, concurrency, last-`SUPER_ADMIN`, audit/outbox and PostgreSQL tests |
| Phase 3C2 administration UX | Protected TR/AR/EN and RTL administration routes, safe client contracts, component/accessibility/security tests |
| Final review and approval | `docs/phase-3/PHASE_3_FINAL_REVIEW.md`, `docs/phase-3/PHASE_3_OWNER_APPROVAL.md`; approved implementation commit `76a9adeca081b3a7fa77199a5b67f259b4943a33` |

Phase 3 is project-owner approved for its verified Identity and Authorization implementation scope. Production Entra, Conditional Access/MFA, session/cookie, break-glass, mutable canonical RBAC, deployment, and all Survey Domain or later business functionality remain outside this approval. The next governed workstream is Survey Domain implementation.

## Pilot demo completion evidence (2026-08-10)

| Concern | Evidence |
| --- | --- |
| Localized staff dashboard and Surveys/Evaluations navigation | `apps/web/app/[locale]/staff/staff-shell.tsx`, survey/evaluation shells, focused component tests |
| Persisted create/edit/reorder/TR-AR-EN workflow | staff survey API/editor/create routes and existing Survey API/repository tests |
| Patient-faithful draft preview | shared `PublicSurvey` presentation used in the staff editor; survey UI/component tests |
| Publish-to-distribution workflow | integrated editor distribution panel, canonical URL parsing, protected QR artifact/bind/activate APIs |
| Anonymous response, low-score comment, FollowUpCase | existing public survey, Response API/repository, Case service/UI and Phase 5 tests |
| Scoped unified evaluation review (all responses plus optional FollowUpCase summary/detail) | `apps/api/src/responses/evaluation.*`, `packages/database/src/response.repository.ts`, `apps/web/app/[locale]/staff/cases`, focused API/UI and database tests |
| First authorized pilot identity | `pilot-staff-provisioning.ts`, CLI test, and `docs/phase-5/PILOT_FIRST_STAFF_PROVISIONING.md` |
| Human-readable governed QR context selection | `GovernedDistributionContext` schema/migration, protected QR administration read API, localized staff selector, controlled Azure provisioning image/CLI, active-reference enforcement during binding, component/HTTP/PostgreSQL tests |
| QR creation step-up and exact published target | existing Entra Authentication Context/`acrs` flow, QR review-and-retry UX, separate published-version binding contract, authorization HTTP tests, and focused web security/component tests |
| Canonical production Step-up redirects | shared CSRF-protected web handoff uses server-only `STAFF_WEB_ORIGIN`; Azure internal-listener regression and CSP form-action coverage |
| Safe old-pilot survey management | existing `ARCHIVED` template state, step-up/CSRF/optimistic archive API, confirmation UX, inactive filtering, and focused service/HTTP tests; no destructive cascade |
| Responsive pilot staff experience | shared localized staff application shell and real Medar logo, dashboard quick actions, consistent evaluations/surveys/QR/identity presentation, focused component/localization tests, and manual 1366px/mobile/Arabic RTL browser review |

The CLI does not change JIT default deny: it is an offline, one-time operational closure that requires an already JIT-linked immutable Entra identity and refuses operation after any active assignment exists. Publication and QR mutations retain the approved step-up requirement and therefore still depend on external Entra Authentication Context configuration.

## Governed survey removal and organization hierarchy (2026-08-15)

| Requirement | Implementation and evidence |
| --- | --- |
| Archived-only governed permanent removal | `SurveyService.removeSurvey`, transactional `SurveyRepository.removeSurvey`, DELETE administration endpoint, localized confirmed UI |
| Immediate QR invalidation without unrelated impact | active bindings to all removed-survey versions are ended and only their sources are retired; repository and public-resolution boundaries preserve unrelated sources |
| Preserve immutable history and open cases | logical `removedAt`; no response/answer/case/activity deletion; case detail exposes removed-source status |
| Separate current and historical evaluations | repository removal filter, `/historical-evaluations` controller, `historical_response.read` canonical permission and negative RBAC coverage |
| Hierarchical governed hospital contexts | parent-linked localized model, protected CRUD API/UI, generic stable QR binding reference, active-context validation |
| Additive deployable persistence | `20260815190000_governed_survey_removal_context_hierarchy` and `GOVERNED_SURVEY_REMOVAL_AND_CONTEXT_HIERARCHY.md` |
| Legacy Pilot compatibility after hierarchy rollout | Survey detail parser retains the established survey contract; nullable `QrSourceBinding.contextId` falls back to legacy department/unit/floor/location references; focused web and PostgreSQL regression tests cover published surveys, QR list/detail, and root localized contexts without a backfill |
| Pilot lifecycle refresh and removal stability | ordered authoritative Web reloads after QR/survey mutations, explicit 204-safe transport handling, allowlisted non-sensitive linked-QR audit count, HTTP contract tests, and PostgreSQL preservation/current-vs-historical regressions |
| Governed QR logical removal and duplicate prevention | nullable `QrSource.removedAt`, migration `20260816133000_qr_source_logical_removal`, serializable atomic bulk removal, pair-scoped advisory locking for operational survey-version/context uniqueness, localized inline administration, and PostgreSQL concurrency/history-preservation tests |
| Public response idempotency and anonymous QR-source duplicate window | distinct response idempotency hash and `public_submission_guard`, stable QR source plus hashed `m_pc` key, configurable rolling 86,400-second window, credentialed bootstrap/refresh state, localized already-received state, 409/`DUPLICATE_RESPONSE_WINDOW`/`Retry-After`, and unit/HTTP/Web/PostgreSQL concurrency tests; no IP identity or fingerprinting |

## R3 Facility Issue evidence (2026-08-21)

| Requirement | Implementation and evidence |
| --- | --- |
| Separate physical/operational aggregate | `FacilityIssue` schema/repository/API; no `FollowUpCase` relation or reuse |
| Every report preserved | immutable `FacilityIssueOccurrence`; PostgreSQL integration verifies repeated and concurrent occurrence counts |
| Permanent report-time Room attribution | normalized `FacilityIssueLocationSnapshot` nodes for Hospital/Building/Floor/Room and optional submission-time primary owner; absent owner evidence yields no inferred Department scope |
| Atomic active-problem linking | Room/category/nullable-subcategory partial unique index, advisory transaction lock, serializable transaction, bounded retry, concurrency test |
| Safe anonymous public endpoint | exact CSRF exemption, opaque active Room source resolution, category/subcategory DTO validation, 500-character plain text, rate limit, no identity/internal IDs |
| Operational lifecycle and evidence | explicit transition matrix, optimistic version, immutable history, audit event, integration-outbox creation/occurrence/status events |
| Dedicated staff operations | localized `/[locale]/staff/facility-issues` queue/detail; new independent permissions; Super Admin full and General Manager read-only grants |
| Deferred scope preserved | no clinical requests, SLA automation, assignment workforce model, routing directory, external delivery, HIS/asset integration, bulk QR, Azure deployment, or Pilot DB |
| Independent Room QR placement | additive `QrSourcePlacement`; governed-binding backfill; placement-based R2/R3 resolution; unchanged Survey binding and response attribution |
| R4 hospital-scale onboarding and shared Room Survey distribution | protected 50-row Room/QR preview and atomic confirmation APIs; protected existing-Room binding preview/confirmation with `ALREADY_BOUND`/`WILL_REPLACE`; serializable final revalidation; R1B Floor UI; governed revisions/audit; Room-aware `/p/` artifact identity with legacy `/survey/` preservation; one immutable published Survey version reused across distinct Room QR sources and response snapshots |
| Room Survey administration discoverability and historical Room evaluation attribution | `/[locale]/staff/surveys/rooms`; Room entry points from Surveys, QR Sources, and Floor administration; existing survey editor/readiness/publication reused; current Room binding projection; evaluation list/detail physical context from immutable response snapshots; authorization-composed Building/Floor/Room filters; focused Web and PostgreSQL regressions |
| Stable Room Survey classification | persisted `SurveyTemplate.purpose` with `GENERAL` default and `ROOM_EXPERIENCE` workflow value; governed migration backfill from explicit Room-context bindings; create/read API contracts; purpose-based Room list, Floor selector, and editor CTAs; arbitrary-code and fake-prefix regressions |
| Room QR projection consistency | Organization Room lifecycle derives from current non-removed `QrSourcePlacement`; Room QR list/detail labels derive from localized governed physical paths with technical codes secondary; published Survey detail derives current non-retired distributions from exact current `QrSourceBinding` SurveyVersion references and represents one version across multiple Rooms |
| Owner-approved ownerless Room QR policy and Step-up UX | placement/provisioning eligibility no longer requires ownership; nullable Facility Issue/response owner evidence remains authoritative; Department scope is never inferred; Survey and QR mutation Step-up remains enforced with one shared localized handoff, safe originating-page return, and explicit retry without automatic mutation replay |
