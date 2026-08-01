# Reporting Requirements

## Status and authority

This Phase 0 draft preserves source requirements and project-owner decisions approved on 2026-08-01. Canonical unresolved items reference `OWNER_DECISION_PACKET.md`.

## Daily report content

- Number of responses.
- Average rating.
- Star distribution.
- Number of follow-up cases created from low-rating responses.
- Open versus closed cases.
- Location or floor.
- Question with the lowest average rating.

## Monthly report content

- Trend over the month.
- Department comparison.
- Location/floor comparison.
- Percentage of 4–5 ratings.
- Percentage of 1–3 ratings.
- Average case resolution time.
- Number of cases by priority.
- Most common reasons for dissatisfaction.
- Each department's performance compared with the previous month.

## Senior-management indicators

- Overall Satisfaction Score.
- Top-box rate: percentage of ratings that are 4 or 5.
- Low-rating rate.
- Open cases.
- Closure rate.
- Average resolution time.
- Department comparison.
- Weekly and monthly trend.
- Heatmap by department and floor.

## Delivery behavior

- A scheduled Worker runs at the end of each day according to the hospital's local time zone.
- A report is generated for each applicable manager.
- Delivery includes an in-app notification, a brief summary email, and a direct dashboard link.
- Patient phone numbers and other patient details are never included in email.
- Daily and monthly scheduled jobs are separate.
- Phase 9 includes report snapshots and retry handling for failed deliveries.
- Quality/Patient Experience receives the authorized daily report.
- The system does not send an immediate email for each individual response.

## Access and export

- General Manager can view, export, and print daily and monthly reports.
- Department Manager can print and export evaluations within the assigned department scope.
- `SUPER_ADMIN` can export all reports.
- Department Manager Phase 7 includes Excel and PDF export.
- Senior Management Phase 8 includes management-level export.
- Large-volume export requires re-authentication or step-up MFA.

## Known analytical limitation

Before HIS integration, the platform can calculate received-survey counts, rating averages, and result distributions. It cannot accurately calculate true patient participation/response rate because the eligible-visit denominator is unavailable. True response-rate calculation is outside Version 1.

## Reporting decisions required

- `[DECISION REQUIRED: DEC-014]` Approve the metric dictionary, including average grain and case-state/duration definitions.
- `[DECISION REQUIRED: DEC-015]` Approve the non-AI method for common dissatisfaction reasons.
- `[DECISION REQUIRED: DEC-018]` Approve cutoffs, time zone, recipients/scopes, email service, and sender.
- `[DECISION REQUIRED: DEC-019]` Approve delivery retry/backoff, missed-run recovery, failure escalation, and bounce handling.
- `[DECISION REQUIRED: DEC-020]` Approve export thresholds, async generation, expiry, download controls, watermarking, and CSV-injection protection.
- `[DECISION REQUIRED: DEC-030]` Approve report-snapshot immutability, regeneration, format, storage, expiry, and retention.
- `[DECISION REQUIRED: DEC-031]` Approve multilingual/RTL print and report quality gates.
- `[DECISION REQUIRED: DEC-032]` Approve pilot report-accuracy and delivery-timeliness thresholds.
