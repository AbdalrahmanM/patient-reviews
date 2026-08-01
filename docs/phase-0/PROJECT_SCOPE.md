# Project Scope

## Status and authority

This is the approved Phase 0 scope baseline derived from the primary architecture source and project-owner decisions approved on 2026-08-01. It does not add hospital policy or expand Version 1 scope. Production and pilot gates are maintained in `OWNER_DECISION_PACKET.md`.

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
2. One shared staff dashboard with System Administration, Department Management, Senior Management, and Quality/Patient Experience navigation determined by permission.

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
- Explicit patient language selection; automatic browser-language detection is deferred.
- Rating, free-text, and versioned single-choice question types.
- Question order, required status, the fixed Version 1 low-rating threshold (any rating <=3), configurable reason-length limits, translations, and thank-you message.
- One editable draft and one active immutable published version per template, with rollback through a newly published version and prospective withdrawal.
- Opaque public QR codes that resolve to a survey template and physical location.
- Multiple QR sources for a reusable survey template.
- QR deactivation and changing the linked survey.

### Responses and follow-up

- Mobile survey completion and double validation.
- Optional contact request.
- Duplicate-submission and abuse controls.
- Response and answer storage linked to the exact survey version.
- Low-rating detection and exactly one automatic follow-up case per qualifying response when any rating is <=3, prioritized by the lowest rating.
- Priority assignment, assignment, notes, statuses, timestamps, and append-only case activity.
- Application-level phone-number encryption, masking, controlled decryption, and audit logging.
- A normal patient survey target of approximately one minute.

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
- One `SUPER_ADMIN` user.
- One trial General Manager.
- One Department Manager.

Pilot monitoring covers survey completion time, mobile errors, duplicate responses, comment clarity, permission correctness, and report accuracy.

- `[DECISION REQUIRED: DEC-032]` Approve the locations, users, duration, measurable success/stop criteria, and go/no-go owner.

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
- Automatic browser-language detection.

The database and API design may account for future possibilities, but must not implement excluded scope in Version 1.

## Scope dependencies and boundaries

- True response rate cannot be calculated until an eligible-visit denominator is available through a future hospital-system integration.
- Production staff passwords are not stored by the platform; authentication is delegated to Microsoft Entra ID.
- Patient details are not included in report emails and are available only after secure login.
- The database is not directly coupled to future hospital systems; future integrations consume explicit outbox events.
- Hospital retention, privacy, legal, Azure-region, Entra, RPO, and RTO policies are not defined by the source.

## Gate status

All logical-design coding blockers are approved. The SRS is finalized as `SRS_V1.md`. Production and pilot decisions remain listed in `OWNER_DECISION_PACKET.md`; Azure region, final RPO/RTO, production identity/session configuration, email ownership, retention durations, cryptographic operations, operational ownership, content approval, and pilot criteria are not approved by this baseline.
