# Module Boundaries - Version 1

## Boundary rules

These are logical NestJS modules inside one deployable API, not Microservices. Each module owns its domain rules and persistence mapping. Controllers/adapters translate transport only. A module may call another module only through a documented application/query contract or consume an event; direct reads of another module's tables are prohibited unless a future approved ADR explicitly permits them.

Cross-cutting audit is exposed as a narrow append port, not a generic god service. Authorization evaluates policy using deliberate identity, assignment, organization, and resource-scope projections; it does not own business workflows. The Worker calls the same application capabilities as interactive flows.

## Dependency diagram

```mermaid
flowchart LR
  ID[Identity] --> USR[Users]
  USR --> AUTH[Authorization]
  USR --> ORG[Organization]
  ORG --> AUTH
  SURV[Surveys] --> SET[SystemSettings]
  SURV --> AUTH
  PUB[SurveyPublication] --> SURV
  PUB --> AUTH
  QR[QRSources] --> ORG
  QR --> PUB
  QR --> AUTH
  ABUSE[AbusePrevention] --> SET
  PUBLIC[PublicSurvey] --> QR
  PUBLIC --> PUB
  PUBLIC --> ABUSE
  PUBLIC --> RESP[Responses]
  RESP --> PUB
  RESP --> CONTACT[ContactRequests]
  RESP --> CASES[Cases]
  CASES --> CONTACT
  CASES --> AUTH
  REPORTS[Reports] --> RESP
  REPORTS --> CASES
  REPORTS --> ORG
  REPORTS --> AUTH
  NOTIFY[Notifications] --> REPORTS
  NOTIFY --> CASES
  ID -.-> AUDIT[Audit]
  USR -.-> AUDIT
  ORG -.-> AUDIT
  SURV -.-> AUDIT
  PUB -.-> AUDIT
  QR -.-> AUDIT
  RESP -.-> AUDIT
  CONTACT -.-> AUDIT
  CASES -.-> AUDIT
  REPORTS -.-> AUDIT
  PUB -.-> INTEG[Integrations]
  QR -.-> INTEG
  RESP -.-> INTEG
  CASES -.-> INTEG
  REPORTS -.-> INTEG
```

Arrows point from a consumer to a dependency. Dashed arrows are narrow append-only cross-cutting ports, not table ownership. Authorization consumes committed user/assignment and organization-structure events into a policy projection, so it does not synchronously call Users or Organization and no compile-time cycle is introduced. Users may validate role codes through Authorization's catalog query; neither module calls the other's commands inside the same path.

## Module contracts

| Module | Responsibility; owned concepts/data | Capabilities, commands, and queries | Events, dependencies, authorization/audit/transaction |
| --- | --- | --- | --- |
| Identity | Validate configured Entra tenant/subject, secure session principal, sign-in lifecycle; owns ExternalIdentity authentication link, not roles | `ResolveStaffIdentity`, `EstablishSession`, `EndSession`; query authenticated principal | Emits `StaffIdentityLinked`, `StaffSignedIn`; depends on Users provisioning port and Audit port; prohibits business-data access; sign-in/link outcomes audited; identity link transaction includes user-link evidence |
| Users | Internal staff lifecycle and authorization-assignment administration; owns InternalUser, UserAssignment, AssignmentScope, ExplicitDeny, DoctorDataEligibility | `ProvisionUser`, `DisableUser`, `ReactivateUser`, `Grant/RevokeAssignment`, `SetExplicitDeny`, `SetDoctorEligibility`; scoped admin queries | Emits lifecycle/authorization-change events; depends on Organization target validation, Role catalog query, Audit; Super-Admin plus `user.manage`/`permission.assign`, step-up where required; assignment change + audit atomic |
| Authorization | Central policy evaluation; owns Role, Permission, RolePermission policy catalog and compiled projections, not business records | `Evaluate(command/query, principal, resourceScope)`, `FilterAuthorizedScope`, policy diagnostics with safe reasons | Consumes user/role/scope changes to invalidate projections; depends on read ports from Users/Organization; prohibited from issuing business commands or reading patient content; every deny is safely audited; evaluation is side-effect free except standardized deny audit |
| Organization | Organizational and physical structure; owns Organization, Department, Unit, Floor, Location | Manage/read structure; validate relationship; resolve typed scope ancestry; produce immutable context descriptor | Emits structure lifecycle events; no dependency on Surveys/Cases/Reports; protected by granular permission/scope, major deactivation step-up; mutation + audit atomic |
| Surveys | Template/draft authoring and managed translations; owns SurveyTemplate and draft content graph | Create template/draft, edit questions/options/translations/rules, preview draft query | Emits draft-change events; depends on SystemSettings governed validation defaults and Audit; Super-Admin permissions only; one-draft invariant inside aggregate transaction |
| SurveyPublication | Validate and publish/withdraw immutable versions; owns PublicationRecord and published-version lifecycle authority | `PublishSurveyVersion`, `WithdrawSurveyVersion`, clone prior version into draft through Surveys contract; published presentation query | Emits `SurveyVersionPublished/Withdrawn`; depends on Surveys snapshot contract, Authorization, Audit, outbox; publication snapshot+record+audit+events atomic; no direct draft table mutation |
| QRSources | QR inventory, effective assignments, activation/deactivation/relink/rotation; owns QRSource, assignments, rotations | Manage lifecycle; resolve internal assignment for public code through restricted port; inventory queries | Emits `QRSourceActivated/Relinked/Rotated/Deactivated`; depends on Organization validation and published-survey eligibility; Super-Admin; lifecycle+audit+outbox atomic; cannot edit survey/org data |
| PublicSurvey | Orchestrate safe unauthenticated presentation/session flow; owns QRResolutionContext projection only | Resolve public code, start anonymous session, get localized presentation/completion result | Consumes active QR/published presentation contracts; depends on QRSources, SurveyPublication, AbusePrevention, Responses submission port; never exposes internal IDs/existence; public validation/rate limits; safe abuse audit where required |
| Responses | Validate and accept exact-version submissions; owns SurveyResponse and typed answers, response snapshot, idempotency record | `AcceptSurveyResponse`; list/detail/export read models are protected and scope-aware | Emits `SurveyResponseAccepted`; depends on published-version validation, QR resolution snapshot, Cases trigger port, ContactRequests creation port, Audit/outbox; acceptance+answers+snapshot+case/contact/events atomic via orchestration; no direct notification call |
| ContactRequests | Optional contact evidence, encrypted phone lifecycle, masking/decryption/withdrawal; owns ContactRequest, ConsentEvidence, EncryptedPhoneValue | Create with response, withdraw, masked projection, authorized decrypt workflow | Emits `ContactRequested/Withdrawn`; depends on cryptography/key port, Authorization, Audit; plaintext exists only in bounded memory; decrypt requires `phone.decrypt`, scope, step-up and audit; contact/evidence/ciphertext atomic |
| Cases | Low-rating service recovery and complaint classification; owns FollowUpCase, Trigger, Assignment, Activity, Classification | Create from accepted response; list/view/assign/transition/note/contact/classify/declassify | Emits `LowRatingCaseCreated`, `CaseAssigned`, `CaseStatusChanged`, `CaseResolved`, `CaseClosed`; depends on immutable response case-input contract, Contact masked/read workflow, Authorization, Audit/outbox; no response-table reads; each command+activity+audit+event atomic |
| Reports | Approved metric computation, live queries, definitions, runs, snapshots, exports; owns MetricDefinition reference, ReportDefinition/Run/Snapshot/artifact metadata | KPI/trend/comparison queries; request export; run scheduled report; authorize artifact access | Emits `DailyReportGenerated`, `MonthlyReportGenerated`; depends on approved scoped read contracts from Responses/Cases/Organization and Authorization before aggregation, Blob adapter, Audit/outbox; cannot define alternate formulas or bypass doctor eligibility; snapshot/run transactions deliberate |
| Notifications | In-app indicators and summary-email delivery metadata; owns notification/delivery records if introduced in Phase 1B | Create scoped indicator, send report-ready summary, list authorized notifications, retry delivery | Consumes case-created/report-generated events; depends on Reports authorized artifact link and email adapter; never includes patient detail; recipient/schedule/retry values DEC-018/019; delivery attempt state transactionally persisted |
| Audit | Standardized append-only security/compliance event and delivery outbox; owns AuditEvent/AuditOutbox | Append within caller transaction; query/export for `audit.read`; deliver to future approved sink | Consumes no raw business payloads; exposes schema-checked safe port; prohibited from patient text/ciphertext/tokens; audit query global-only and audited; event+outbox atomic |
| Integrations | Event envelope registry, integration-outbox persistence/delivery, future connector contracts; owns IntegrationOutboxEvent/delivery attempts | Append through producer transaction; claim/deliver/retry/dead-letter; schema compatibility checks | Consumes versioned safe outbox events only; no direct business tables or synchronous HIS calls; future connectors out of V1; payload/event meaning immutable, attempt state separate |
| AbusePrevention | Public rate/idempotency/suspicion policy and privacy-minimized signals; owns AbuseSignal and transient counters through approved adapters | Assess QR/session/submission, record allowlisted signal, require configured CAPTCHA, reject safely | Depends on SystemSettings approved parameters and Audit safe-deny port; no aggressive fingerprinting; exact values/provider DEC-025; decision is made before Responses mutation |
| SystemSettings | Governed non-secret configuration and versioned managed defaults; owns approved configurable settings, not Key Vault secrets | Read effective setting; Super-Admin manage non-retention/retention settings through separate permissions | Emits settings-changed; depends on Audit only; no business-table access; retention change step-up; mutation+audit atomic; unresolved production values remain absent |

## Prohibited dependencies

1. No module may query another module's tables, import its persistence repository, or join through its ORM model directly.
2. PublicSurvey may not implement a second set of answer rules; it uses the same published rules and Responses validation contract.
3. Reports may not read unrestricted data and filter afterward; authorization and doctor eligibility are applied before aggregation/export.
4. Notifications may not receive phone data, patient free text, or unrestricted report contents.
5. Integrations may not synchronously call future systems from a core business transaction.
6. Audit may not accept arbitrary request/response bodies or unvalidated metadata.
7. Authorization may not become a workflow orchestrator, identity provider, or generic data-access facade.

## Transactional boundaries

- **Response acceptance:** one database transaction covers response/answers/context/idempotency outcome, contact records when present, exactly one case and all triggers when qualifying, required audit append, and producer outbox events.
- **Publication and QR lifecycle:** state change, evidence/history, audit, and outbox event are atomic.
- **Case command:** case state/property change, CaseActivity, AuditEvent, and applicable integration event are atomic.
- **Authorization change:** assignment/deny/eligibility mutation and audit are atomic; cache invalidation follows commit and logical policy reads authoritative current state.
- **Report generation:** run state transitions are recoverable; an immutable snapshot and generated-event append commit together. Blob upload finalization uses an explicit staged/final state because Blob Storage is outside the database transaction.

## Future extraction considerations

Module contracts, event envelopes, and ownership make later extraction possible, but extraction is not a Version 1 goal. Any independent service deployment, distributed ownership, or synchronous network dependency requires measured need and an approved ADR. Strongest future seams are Notifications and external connectors; the response/case/publication consistency boundaries should remain co-located unless an approved redesign preserves their atomic invariants.
