# Reporting Requirements

## Status and authority

This is a source-derived Phase 0 draft. Metric formulas, recipients, schedules, and operational policies not stated by the source are marked **[DECISION REQUIRED]**.

## Daily report content

- Number of responses.
- Average rating.
- Star distribution.
- Number of negative cases.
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

## Access and export

- General Manager can view, export, and print daily and monthly reports.
- Department Manager can print and export evaluations within the assigned department scope.
- Super Admin can export all reports.
- Department Manager Phase 7 includes Excel and PDF export.
- Senior Management Phase 8 includes management-level export.
- Large-volume export requires re-authentication or step-up MFA.

## Known analytical limitation

Before HIS integration, the platform can calculate received-survey counts, rating averages, and result distributions. It cannot accurately calculate true patient participation/response rate because the eligible-visit denominator is unavailable. True response-rate calculation is outside Version 1.

## Reporting decisions required

- [DECISION REQUIRED] Approve a metric dictionary defining numerator, denominator, grain, filters, rounding, null handling, weighting, and time zone for every metric.
- [DECISION REQUIRED] Define whether averages use questions, responses, surveys, locations, or another weighting basis.
- [DECISION REQUIRED] Define “negative case,” “open,” “closed,” “closure rate,” “resolution time,” and previous-period comparison.
- [DECISION REQUIRED] Define how “most common reasons for dissatisfaction” is produced when initial data is free text and AI analysis is outside Version 1.
- [DECISION REQUIRED] Approve exact daily/monthly cutoff times, hospital time zone, daylight-saving behavior, late submissions, and rerun behavior.
- [DECISION REQUIRED] Approve recipients and data scopes for each report and notification type.
- [DECISION REQUIRED] Select the email delivery service, sender identity, delivery retry/backoff, failure escalation, and bounce handling.
- [DECISION REQUIRED] Define report snapshot immutability, regeneration, file format, storage, expiry, and retention.
- [DECISION REQUIRED] Define export row/size thresholds, asynchronous generation, expiry, download controls, and CSV-injection protection.
- [DECISION REQUIRED] Define printing requirements and multilingual/RTL report layouts.
- [DECISION REQUIRED] Approve pilot thresholds for report accuracy and acceptable delivery timeliness.
