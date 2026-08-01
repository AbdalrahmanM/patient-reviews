# Technical Architecture & Implementation Plan

**Patient Satisfaction & Quality Evaluation System**

Companion document to the Software Requirements Specification (SRS v1.0)

- Version: 1.0
- Date: August 1, 2026
- Prepared by: System Administrator (Project Owner)

> Transcription note: This file is a faithful Markdown extraction of the source DOCX. The original remains authoritative. Recommendations and unresolved decisions are documented separately.

> Source page furniture: the repeating header reads “Patient Satisfaction Evaluation System — Technical Architecture v1.0”; the footer uses “Page {PAGE} of {NUMPAGES}” fields.

## 1. Architectural Decision

The recommended approach is to build the system initially as a Modular Monolith:

- A single web application.
- A separate, well-organized API structured into Modules.
- A single database.
- A dedicated Worker for scheduled reports and notifications.
- An internal design that allows parts of the system to be split into independent services later, without a full rebuild.

We will not start with Microservices, since that would significantly increase the complexity of deployment, monitoring, and testing for a single developer. However, the system will be organized from day one in a way that allows future scaling and integration with hospital systems.

## 2. Technology Stack

### 2.1 Frontend — Next.js + TypeScript

The Next.js App Router will be used to build:

- The patient-facing interface.
- The Admin dashboard.
- The Department Manager dashboard.
- The Senior Management dashboard.
- Multilingual pages.
- Printable pages.
- Mobile-responsive interfaces.

The App Router supports shared layouts, Server Components, Server Functions, and route grouping — well suited for a single project that contains both a public-facing part and an administrative dashboard.

| Function | Technology |
| --- | --- |
| Styling | Tailwind CSS |
| UI components | shadcn/ui or internal component library |
| Forms | React Hook Form |
| Validation | Zod |
| Internationalization | next-intl |
| Charts | Recharts |
| Tables | TanStack Table |
| Data fetching / caching | TanStack Query |
| Visual/E2E testing | Playwright |

### 2.2 Backend — NestJS + TypeScript

A standalone API will be built with NestJS, organized into Modules. NestJS fits this project well because it relies on a clear Module architecture, is designed for scalable TypeScript applications, and provides a migration path toward Microservices patterns in the future without requiring us to start with them now.

### 2.3 Database — PostgreSQL + Prisma ORM

- PostgreSQL as the primary database.
- Prisma to manage the schema, migrations, and queries.
- A separate database per environment: Development, Staging, and Production.

Prisma supports PostgreSQL and compatible databases, and provides a TypeScript client with a clear workflow for schema management and migrations.

### 2.4 Hosting — Microsoft Azure

Proposed production setup:

| Component | Azure Service |
| --- | --- |
| Next.js frontend | Azure Container Apps |
| NestJS API | Azure Container Apps |
| Scheduled jobs | Azure Container Apps Jobs |
| Database | Azure Database for PostgreSQL Flexible Server |
| Images and reports | Azure Blob Storage |
| Keys and secrets | Azure Key Vault |
| Perimeter protection | Azure Front Door Premium + WAF |
| Staff sign-in | Microsoft Entra ID |
| Monitoring | Application Insights + Log Analytics |
| Docker images | Azure Container Registry |

Azure Container Apps allows running containerized applications without directly managing servers or Kubernetes, and supports scheduled Jobs that can be used for daily and monthly reports.

Azure Database for PostgreSQL Flexible Server provides encryption of data at rest, automated backups, and private network connectivity. Networking, backup, and retention settings must still be configured according to the hospital's policy rather than relying solely on the defaults.

## 3. One Application, Three Dashboard Types

We will not build three separate dashboard projects. Instead, we will build a single dashboard whose menus and data change according to the signed-in user's permissions.

The routes stay the same; the navigation and the data returned differ based on the user's role.

#### Super Admin

As the system administrator, this role can:

- Access all departments and all evaluations.
- Create and manage departments, units, and floors.
- Create surveys.
- Edit questions and translations.
- Publish new survey versions.
- Create and deactivate QR codes.
- Manage users and permissions.
- Access Audit Logs.
- Manage system settings.
- Export all reports.

#### General Manager

- View all departments.
- View doctors' evaluations.
- Compare departments.
- View overall performance indicators (KPIs).
- View open and closed complaints.
- View daily and monthly reports.
- Export and print reports.
- Read-only access — cannot modify the system's structure.

#### Chief Medical Officer

- View doctors' evaluations.
- Compare medical service evaluations.
- Follow up on negative doctor-related cases.
- Cannot view system settings or evaluations they are not authorized to see.

#### Department Manager

- View only their own department, or departments explicitly assigned to them.
- View the locations and units under their department.
- Read evaluations.
- Print and export their department's evaluations.
- Follow up on negative cases.
- Add internal notes.
- Assign a case to a staff member, if granted that permission.
- Cannot view other departments.

#### Quality / Patient Experience

- Follow up on negative cases they are authorized to see.
- Receive the daily report.
- Track resolution time.
- Add notes and change the follow-up status.

Since doctor evaluations must only be visible to the Admin, the General Manager, and the Chief Medical Officer, the Quality/Patient Experience role will not be granted access to those details unless this policy is changed later.

## 4. Authorization Will Not Rely on Hiding Buttons Alone

Two layers will be enforced:

1. Role-Based Access Control (RBAC).
2. Data Scope / Row-Level Authorization.

For example, hiding the "Orthopedics" department from a nursing supervisor's interface is not sufficient on its own. The backend itself must reject any request that attempts to fetch evaluations for a department the user is not authorized to access.

Every query must enforce the applicable data scope, and unauthorized access attempts will be logged.

## 5. How QR Codes Are Organized

There is an important distinction between:

- The survey template.
- The QR source (where the code was scanned).

We can have a single nursing survey template, while multiple QR codes open that same survey and each one identifies the location it was scanned from.

Example: every QR code opens a link such as a short public code — e.g. a8Jk2LmP — which does not contain the department name or floor. When opened, the system looks it up in the database to resolve which template and location it belongs to.

As a result:

- The patient does not need to select a department manually.
- The system automatically knows the source of the survey response.
- No internal information is exposed in the link itself.
- A QR code can be deactivated, or its linked survey can be changed, at any time.
- The same survey template can be reused across multiple physical locations.

#### Important note

If a single physical QR code is used for all nursing evaluations across the entire hospital, it becomes impossible to know which floor or location the feedback came from.

The correct approach is:

- One nursing survey template + multiple QR sources per location.
- The same applies to doctor evaluations: one doctors' survey template + a different QR code for every location that needs to be analyzed separately.

The printed design of the QR label can look identical across locations, while each physical label encodes a different code behind the scenes.

## 6. Survey Design & Question Management

The Admin defines, for each survey:

- Survey name.
- Category: doctors, nursing, department, or service.
- Supported languages.
- Questions.
- Question order.
- Answer type.
- Whether the question is required.
- The low-rating threshold.
- The minimum comment length.
- The thank-you message.

#### Initial question types

- Star / numeric rating.
- Free-text comment.
- (Additional types can be added later, e.g. multiple choice.)

### Versioning

This is one of the most important points to implement from day one.

When a published question is edited, we do not modify the version that already has prior responses attached to it. Instead:

1. A new draft version of the survey is created for editing.
2. Once the changes are approved, a new version is published and becomes the active version going forward.

Every response remains permanently linked to the exact version the patient answered. Otherwise, historical reports would become inaccurate after question wording changes.

## 7. Low-Rating Logic

Default rule: when a rating falls at or below the configured threshold, the comment field becomes mandatory.

Suggested initial thresholds (configurable by the Admin):

- At least 4 words.
- At least 20 characters after trimming extra whitespace.
- A maximum of 1000 characters.

These limits must be adjustable from the Admin panel.

#### Validation messages (per language)

- Arabic, Turkish, and English versions of the warning message must all be defined and stored as translatable content, not hard-coded in a single language.

#### Double validation

On the mobile interface: the patient sees the error and the required field immediately, before attempting to submit.

On the backend: even if JavaScript is bypassed or a request is submitted manually, the API must reject the request. Validation must never rely on the browser alone.

## 8. Negative Case Management

When a rating of 3 or below is received:

1. The response is saved.
2. A FollowUpCase record is created.
3. Its priority is calculated automatically.
4. A badge appears inside the relevant manager's dashboard.
5. It is included in the daily report.

| Lowest Rating | Priority |
| --- | --- |
| 3 | Medium |
| 2 | High |
| 1 | Critical |

### Case record fields

- Case number.
- Department.
- Unit and floor.
- Ratings.
- Patient comment.
- Whether contact was requested.
- Encrypted phone number.
- Assigned staff member.
- Internal notes.
- Status.
- Priority.
- Creation date.
- Date of first review.
- Date of contact.
- Date of resolution.
- Closing date.
- A complete history of every change.

Previous edits are never deleted. Instead, a CaseActivity entry is created for every action taken on the case, preserving a full audit trail.

## 9. Notifications Without Overwhelming Managers

Two separate mechanisms will be used:

#### In-app notification

Appears immediately when the user logs in. It does not trigger a sound or an email the instant every single rating arrives.

#### Daily report

At the end of each day, a scheduled Worker runs according to the hospital's local time zone and generates a report for each manager, then sends:

- An in-app notification.
- A brief summary email.
- A direct link to the dashboard.

The phone number or other patient details are never included in the email; those details only appear after a secure login.

Azure Container Apps Jobs can be scheduled via Cron, so a dedicated job can be used for the daily report and another for the monthly report.

## 10. Reports & Analytics

### Daily report

- Number of responses.
- Average rating.
- Star distribution.
- Number of negative cases.
- Open vs. closed cases.
- Location or floor.
- The question with the lowest average rating.

### Monthly report

- Trend over the month.
- Department comparison.
- Location/floor comparison.
- Percentage of 4–5 ratings.
- Percentage of 1–3 ratings.
- Average case resolution time.
- Number of cases by priority.
- Most common reasons for dissatisfaction.
- Each department's performance compared to the previous month.

### Senior management indicators

- Overall Satisfaction Score.
- Top-box rate (percentage of 4s and 5s).
- Low-rating rate.
- Open cases.
- Closure rate.
- Average resolution time.
- Department comparison.
- Weekly and monthly trend.
- A heatmap by department and floor.

#### Important constraint

Before integration with the HIS, we can determine: the number of surveys received, rating averages, and the distribution of results.

However, we cannot accurately calculate the true patient participation (response) rate, because we do not know the number of eligible visits that should have received the survey. After integrating with the hospital system, that denominator becomes available.

## 11. Login

Staff passwords will not be stored inside our own system in production.

Microsoft Entra ID will be used instead. The Microsoft identity platform relies on OAuth 2.0 and OpenID Connect to protect web applications and APIs, and Multi-Factor Authentication (MFA) can be enforced through Conditional Access policies.

### Sign-in experience

#### First time

- Sign in with the organizational work account.
- MFA.
- Accept organizational policies, if required.
- An internal user record is created and linked to the Entra Object ID.

#### Subsequent logins

- Microsoft SSO.
- A secure session.
- The manager does not need to re-enter a password every time, as long as the organizational session remains valid.

### Sensitive operations

Re-authentication or step-up MFA will be required when:

- Changing a user's permissions.
- Granting Super Admin access.
- Exporting a large volume of data.
- Decrypting a phone number.
- Changing data retention settings.
- Deleting or deactivating a major department.

## 12. Phone Number Storage

Phone numbers will never be stored as plain text.

- Encryption is applied at the application level.
- The encryption key is never stored in the codebase or in a .env file in production.
- It is protected through Azure Key Vault.
- Decryption is only possible for specific, authorized permissions.
- Every decryption action is recorded in the Audit Log.

In list views, the number is displayed in masked form (e.g. partially hidden digits).

Azure Key Vault is designed for storing secrets and keys, and the application can access it using a Managed Identity without embedding passwords or static keys in the code.

## 13. Security Layers

### Network level

- HTTPS only.
- HSTS.
- Azure Front Door.
- Web Application Firewall (WAF).
- The database is not exposed to the internet.
- PostgreSQL is only accessible via the private network.
- The API is not exposed directly outside of the required routes.

Azure Front Door WAF provides rules to protect the application, including rate-limiting rules based on the request source and other conditions.

### Application level

- A strict Content Security Policy (CSP).
- CSRF protection.
- Secure, HttpOnly, and SameSite cookies.
- CORS restricted to approved domains.
- Input sanitization.
- Validation of all DTOs.
- XSS prevention.
- SQL Injection prevention via the ORM and parameterized queries.
- Prevention of Broken Access Control.
- An Idempotency Key when submitting a survey.
- A maximum size limit for requests and comments.
- Stack traces are hidden from end users.

### Against survey abuse

We will not rely on IP address alone, since many patients may share the same hospital Wi-Fi network. Instead, a combination of signals will be used:

- Rate limiting by IP.
- Rate limiting by QR source.
- An anonymous session cookie.
- An Idempotency Token for each submission attempt.
- A reasonable minimum time before a submission is accepted.
- Detection of repeated, identical submissions.
- CAPTCHA shown only when suspicious behavior is detected.
- Logging abuse indicators without collecting aggressive device fingerprints.
- Future enhancement: a One-Time Visit Token.

## 14. Logging & Monitoring

Two categories of logs are required:

### Audit Logs

Records administrative actions, such as:

- Who signed in?
- Who edited a question?
- Who published a new version?
- Who viewed a phone number?
- Who exported a report?
- Who changed a complaint's status?
- Who granted a permission?

### Technical Logs

- API errors.
- Failed report deliveries.
- Slow queries.
- Failed login attempts.
- Database connection errors.
- Response-time rates.

Application Insights, part of Azure Monitor, will be used to track application performance, errors, requests, and telemetry — using OpenTelemetry instead of building a custom monitoring system from scratch.

## 15. Core Data Model

Key relationships and entities include departments, units/floors, QR sources, survey templates and their versions, questions, responses, answers, follow-up cases and their activity log, users, roles and permissions, and audit/technical logs — consistent with the conceptual model described in the SRS (Section 7).

Introducing an integration_outbox table from the very beginning is important. When a response arrives, the system internally creates an Event record for it.

In the future, a Connector can consume these events and forward them to the HIS, Microsoft Teams, or any other system — without coupling our database directly to the hospital's system.

## 16. Project Structure

The project will be a Monorepo using pnpm workspaces. This keeps the frontend, the API, and the Worker logically separate from one another, while still being managed within a single repository.

## 17. Implementation Roadmap

### Phase 0 — Requirements Baseline

Before writing any code, the following documents will be finalized:

- PROJECT_SCOPE.md
- USER_ROLES.md
- RBAC_MATRIX.md
- SURVEY_RULES.md
- REPORTING_REQUIREMENTS.md
- SECURITY_REQUIREMENTS.md
- DATA_RETENTION.md
- ACCEPTANCE_CRITERIA.md

### Phase 1 — System Design

- Architecture diagram.
- Database ERD.
- API boundaries.
- QR flow.
- Survey versioning design.
- Threat model.
- Wireframes for all four interfaces: patient, admin, department manager, senior management.

### Phase 2 — Project Setup

- Monorepo.
- Next.js.
- NestJS.
- Local PostgreSQL via Docker.
- Prisma.
- ESLint and Prettier.
- Tests.
- Development and Staging environments.
- Initial CI/CD.

### Phase 3 — Login & Permissions

- Entra ID integration.
- Users.
- Roles.
- Permissions.
- Department scopes.
- Guards in the API.
- Audit logs for logins and permission changes.

### Phase 4 — Minimal Admin Interface

Admin UI development begins here, limited to what the first end-to-end path requires:

- Create a department.
- Create a unit, floor, and location.
- Create a survey.
- Add questions.
- Add translations.
- Preview.
- Publish.
- Create a QR source.

### Phase 5 — Patient Interface

- Scan the QR code.
- Resolve the public code.
- Select a language.
- Display the questions.
- Mobile-first design.
- Star rating.
- Conditional comment.
- Optional contact request.
- Double validation.
- Thank-you page.
- Duplicate-submission protection.

### Phase 6 — Receiving Results

- Responses.
- Answers.
- Average calculation.
- Low-rating detection.
- Case creation.
- Priority assignment.
- Phone number encryption.
- Displaying the result to the Admin.

At the end of this phase, we have a complete Vertical Slice working end-to-end.

### Phase 7 — Department Manager Dashboard

- List of evaluations.
- Filters.
- Response details.
- Negative cases.
- Assignment and follow-up.
- Internal notes.
- Printing.
- Excel and PDF export.
- Department-level permissions.

### Phase 8 — Senior Management Dashboard

- Department selector.
- KPIs.
- Department comparison.
- Trends.
- Open and closed complaints.
- Heatmaps.
- Monthly reports.
- Management-level export.

### Phase 9 — Reports & Notifications

- Daily digest.
- Monthly report.
- In-app notifications.
- Email summaries.
- Report snapshots.
- Retry mechanism for failed deliveries.

### Phase 10 — Security Hardening

- WAF.
- Rate limiting.
- CSP.
- CSRF.
- Secure sessions.
- Key Vault.
- Encryption.
- Backup restore testing.
- Dependency scanning.
- Penetration-testing checklist.
- Permission tests.
- Audit review.

### Phase 11 — Azure Deployment

- Container Registry.
- Container Apps.
- PostgreSQL Flexible Server.
- Private networking.
- Front Door.
- Key Vault.
- Application Insights.
- Custom domain.
- TLS.
- Staging, then Production.

### Phase 12 — Pilot

We start with a limited scope:

- Doctors' survey.
- Nursing survey.
- Two or three locations.
- One Admin user.
- One trial General Manager.
- One Department Manager.

Then we monitor:

- Survey completion time.
- Mobile errors.
- Number of duplicate responses.
- Clarity of comments.
- Correctness of permissions.
- Accuracy of reports.

## 18. What Will Not Be Built in Version 1

To avoid scope creep, the following are explicitly out of scope for the first release:

- HIS integration.
- A dedicated QR code per individual visit.
- SMS or WhatsApp messaging.
- Question editing by department heads.
- A standalone mobile app.
- AI-based comment analysis.
- Microservices.
- Power BI.
- Evaluation of a specific, named physician.
- Calculating the true response rate.

However, the database and API design will account for these possibilities.

## 19. Final Execution Order

The agreed sequence to begin with:

1. Finalize the requirements document.
2. Build the RBAC matrix.
3. Design the database.
4. Draw wireframes for all user types.
5. Set up the project.
6. Implement login and permissions.
7. Build only the core part of the Admin interface.
8. Build the patient interface.
9. Complete the submission and case-management flow.
10. After this path succeeds, expand the Admin panel and the management dashboards.
