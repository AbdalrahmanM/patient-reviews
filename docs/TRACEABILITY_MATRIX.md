# Requirements Traceability Matrix

## Use and classification

This matrix maps major source requirements to planning boundaries and verification categories. Planned module names are **architectural planning labels**, not yet approved source-code package names. Their final boundaries are a Phase 1 design decision.

Status values:

- **Baseline documented**: represented in the documentation baseline; no code exists.
- **Decision required**: source requirement exists but implementation semantics are unresolved.
- **Deferred by scope**: explicitly outside Version 1.

| Req ID | Major requirement | Source section | Planned module/boundary | Planned test category | Phase | Current status |
| --- | --- | --- | --- | --- | --- | --- |
| R-001 | Modular Monolith; no initial Microservices | §1 | Platform architecture | Architecture/conformance | 1–2 | Baseline documented |
| R-002 | Next.js patient and shared staff web application | §2.1, §3 | Web application | E2E, accessibility | 2, 4–8 | Baseline documented |
| R-003 | Modular standalone NestJS API | §2.2 | API composition | Integration, architecture | 2 | Baseline documented |
| R-004 | PostgreSQL with Prisma and separate environment databases | §2.3 | Persistence | Migration, integration | 2 | Baseline documented |
| R-005 | Separate Worker for scheduled reports/notifications | §1, §9 | Worker/jobs | Unit, integration, job E2E | 2, 9 | Baseline documented |
| R-006 | Azure target services and private database networking | §2.4, §13, §17 Phase 11 | Cloud platform | Security, deployment, restore | 10–11 | Decision required |
| R-007 | Single dashboard changes menus/data by permission | §3 | Staff web + access policy | E2E, authorization | 3, 7–8 | Baseline documented |
| R-008 | Super Admin global capabilities | §3 | Access policy/admin | Unit, integration, E2E | 3–4 | Decision required |
| R-009 | General Manager read-only global reporting | §3 | Access policy/reporting | Authorization integration, E2E | 3, 8 | Decision required |
| R-010 | CMO doctor-related scoped access | §3 | Access policy/cases | Authorization integration, E2E | 3, 8 | Decision required |
| R-011 | Department Manager assigned-scope access | §3–4 | Access policy/cases | Negative authorization, E2E | 3, 7 | Decision required |
| R-012 | Quality/Patient Experience scoped follow-up; no doctor details | §3 | Access policy/cases | Negative authorization, E2E | 3, 7–9 | Decision required |
| R-013 | Backend RBAC plus row/data-scope authorization | §4 | Access policy | Unit, integration, security | 3 | Decision required |
| R-014 | Unauthorized access attempts are rejected and logged | §4, §14 | Access policy/audit | Integration, security | 3, 10 | Baseline documented |
| R-015 | Opaque QR code resolves template and location | §5 | QR sources/public survey | Unit, integration, E2E, security | 4–5 | Baseline documented |
| R-016 | Reusable template with multiple location QR sources | §5 | QR sources/surveys | Integration, E2E | 4–5 | Baseline documented |
| R-017 | Survey definition, translations, ordering, thresholds, message | §6 | Surveys/content | Unit, integration, E2E | 4–5 | Decision required |
| R-018 | Rating and free-text initial question types | §6 | Surveys/responses | Unit, E2E | 4–6 | Baseline documented |
| R-019 | Immutable published versions and exact response linkage | §6 | Surveys/responses | Unit, database integration, E2E | 4–6 | Baseline documented |
| R-020 | Low rating makes comment mandatory; double validation | §7 | Survey validation | Unit, API integration, E2E | 5 | Decision required |
| R-021 | Rating ≤3 creates case and maps 3/2/1 to Medium/High/Critical | §8 | Responses/cases | Unit, transaction integration, E2E | 6 | Decision required |
| R-022 | Case fields, timestamps, assignment, notes, append-only activity | §8 | Cases/case activity | Unit, database integration, E2E | 6–7 | Decision required |
| R-023 | Immediate in-app indicator and scheduled digest, no patient data in email | §9 | Notifications/worker | Unit, integration, E2E, privacy | 7, 9 | Decision required |
| R-024 | Daily report measures | §10 | Reporting | Unit, aggregate integration, E2E | 9 | Decision required |
| R-025 | Monthly report measures and prior-month comparison | §10 | Reporting | Unit, aggregate integration, E2E | 8–9 | Decision required |
| R-026 | Senior-management KPIs, trends, heatmap | §10 | Reporting/staff web | Unit, integration, E2E | 8 | Decision required |
| R-027 | Do not calculate true response rate before denominator integration | §10, §18 | Reporting | Unit, UI E2E | Version 1 | Baseline documented |
| R-028 | Production staff auth through Entra ID and secure session | §11 | Identity/session | Integration, E2E, security | 3 | Decision required |
| R-029 | Step-up MFA for source-listed sensitive operations | §11 | Identity/access policy | Integration, E2E, security | 3, 10 | Decision required |
| R-030 | Application-level phone encryption, Key Vault, mask, audit decryption | §12 | Sensitive data/key adapter/audit | Unit, integration, security | 6, 10 | Decision required |
| R-031 | HTTPS, HSTS, Front Door/WAF, private DB, restricted API/CORS | §13 | Cloud/perimeter/API | Security, deployment | 10–11 | Decision required |
| R-032 | CSP, CSRF, secure cookies, validation, safe errors, request limits | §13 | Web/API security | Unit, integration, E2E, security | 5, 10 | Decision required |
| R-033 | Multi-signal survey-abuse and duplicate protection | §13 | Public survey/abuse | Unit, integration, security/load | 5 | Decision required |
| R-034 | Separate audit and technical logging with Azure telemetry | §14 | Audit/observability | Integration, security, operational | 3, 9–11 | Decision required |
| R-035 | Integration outbox for future connectors | §15 | Integration outbox | Transaction integration, contract | 6/future | Baseline documented |
| R-036 | pnpm monorepo separates web, API, and Worker | §16 | Repository/build | Build/conformance | 2 | Baseline documented |
| R-037 | Phase 0–12 implementation sequence | §17 | Governance/delivery | Gate review | 0–12 | Baseline documented |
| R-038 | Pilot scope and monitored outcomes | §17 Phase 12 | Pilot/operations | Pilot acceptance | 12 | Decision required |
| R-039 | HIS integration deferred | §18 | Future connector | Contract/integration (future) | Future | Deferred by scope |
| R-040 | Named-physician evaluation deferred | §18 | Surveys/reporting | Authorization/privacy (future) | Future | Deferred by scope |
| R-041 | SMS/WhatsApp, mobile app, AI analysis, Power BI deferred | §18 | Future capabilities | To be defined | Future | Deferred by scope |
| R-042 | Microservices deferred | §18 | Platform architecture | Architecture/conformance | Future | Deferred by scope |

## Maintenance rule

When implementation begins, replace planning labels with approved module paths, link tests/migrations/ADRs, and update status without removing the original source-section reference.
