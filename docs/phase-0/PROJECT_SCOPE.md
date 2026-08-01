# Project Scope

## Status and authority

This is a Phase 0 draft derived only from `docs/source/Technical_Architecture_Implementation_Plan.docx`. It does not add hospital policy or expand Version 1 scope. Items marked **[DECISION REQUIRED]** require project-owner approval.

## Product purpose

The Medar Patient Experience Platform will collect multilingual patient satisfaction evaluations through location-specific QR sources, preserve the exact survey version answered, present role- and department-scoped results to staff, create follow-up cases for negative ratings, and produce operational and management reporting.

## Version 1 delivery model

- Modular Monolith.
- pnpm monorepo.
- One Next.js web application containing the patient experience and staff dashboard experiences.
- A standalone modular NestJS API.
- A separate Worker for scheduled reports and notifications.
- One PostgreSQL database per environment, managed through Prisma.
- Development, Staging, and Production environments.
- Microsoft Azure production target.

## In-scope interfaces

1. Patient-facing, mobile-first survey interface.
2. Admin dashboard.
3. Department Manager dashboard.
4. Senior Management dashboard.

The staff dashboard is one application whose menus and returned data change according to backend-enforced role permissions and data scope.

## In-scope Version 1 capabilities

### Organization and access

- Departments, units, floors, and locations.
- Staff sign-in through Microsoft Entra ID in production.
- Users, roles, permissions, and department scopes.
- RBAC and backend data-scope authorization.
- Audit events for administrative and security-relevant actions.

### Surveys and QR sources

- Survey templates categorized as doctors, nursing, department, or service.
- Turkish, Arabic, and English content from the beginning.
- Rating and free-text question types.
- Question order, required status, low-rating threshold, comment limits, translations, and thank-you message.
- Draft-to-published survey versioning with immutable published history.
- Opaque public QR codes that resolve to a survey template and physical location.
- Multiple QR sources for a reusable survey template.
- QR deactivation and changing the linked survey.

### Responses and follow-up

- Mobile survey completion and double validation.
- Optional contact request.
- Duplicate-submission and abuse controls.
- Response and answer storage linked to the exact survey version.
- Low-rating detection and automatic follow-up-case creation.
- Priority assignment, assignment, notes, statuses, timestamps, and append-only case activity.
- Application-level phone-number encryption, masking, controlled decryption, and audit logging.

### Dashboards, reports, and notifications

- Scoped evaluation lists, filters, details, printing, and Excel/PDF export.
- Department and senior-management KPIs, comparisons, trends, heatmaps, and case views.
- Daily and monthly reports.
- In-app notifications, email summaries, dashboard links, report snapshots, and retry handling.
- Application and technical monitoring through Application Insights, Log Analytics, and OpenTelemetry.

## Pilot scope

The source defines a limited pilot with:

- Doctors' survey.
- Nursing survey.
- Two or three locations.
- One Admin user.
- One trial General Manager.
- One Department Manager.

Pilot monitoring covers survey completion time, mobile errors, duplicate responses, comment clarity, permission correctness, and report accuracy.

- [DECISION REQUIRED] Approve whether the pilot uses two or three locations and identify them.
- [DECISION REQUIRED] Identify the pilot users and approval owner.
- [DECISION REQUIRED] Define measurable pilot success and stop/go criteria.

## Explicit Version 1 exclusions

- HIS integration.
- A dedicated QR code per individual visit.
- SMS or WhatsApp messaging.
- Question editing by department heads.
- A standalone mobile app.
- AI-based comment analysis.
- Microservices.
- Power BI.
- Evaluation of a specific, named physician.
- Calculating the true patient response rate.

The database and API design may account for future possibilities, but must not implement excluded scope in Version 1.

## Scope dependencies and boundaries

- True response rate cannot be calculated until an eligible-visit denominator is available through a future hospital-system integration.
- Production staff passwords are not stored by the platform; authentication is delegated to Microsoft Entra ID.
- Patient details are not included in report emails and are available only after secure login.
- The database is not directly coupled to future hospital systems; future integrations consume explicit outbox events.
- Hospital retention, privacy, legal, Azure-region, Entra, RPO, and RTO policies are not defined by the source.

## Baseline decisions still required

- [DECISION REQUIRED] Provide and approve the referenced SRS v1.0 and document precedence.
- [DECISION REQUIRED] Approve the canonical definitions of “dashboard type,” “senior management,” “negative case,” and “complaint.”
- [DECISION REQUIRED] Approve detailed role permissions and data scopes.
- [DECISION REQUIRED] Approve calculation rules, case thresholds, case lifecycle, retention, consent, deployment, and operational policies referenced in the other Phase 0 drafts.
