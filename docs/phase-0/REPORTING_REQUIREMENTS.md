# Reporting Requirements - Version 1

## Status and authority

Approved logical reporting baseline. Metric formulas are governed by `METRIC_DICTIONARY_V1.md`. Delivery, export, artifact, translation, and pilot parameters remain production/pilot gates.

## Daily content

- Response count.
- Overall satisfaction score (daily average rating).
- Star distribution with explicit survey/question-version grouping.
- Number of follow-up cases created from qualifying responses.
- Open, resolved, and closed case counts as applicable.
- Location/floor analysis.
- Exact question version with the lowest `question_average`.

## Monthly content

- Monthly trend using governed named metrics.
- Department and location/floor comparison.
- `top_box_rate` and `low_rating_rate`.
- `average_resolution_time`.
- Cases by priority.
- Common patient-selected structured dissatisfaction reasons.
- Previous-month comparison using the same metric and authorization/scope rules.

## Senior-management indicators

- `overall_satisfaction_score`.
- `top_box_rate`.
- `low_rating_rate`.
- `open_cases`, `resolved_cases`, and `closed_cases` where applicable.
- `closure_rate`.
- `average_resolution_time`.
- Department comparison, weekly/monthly trends, and department/floor heatmaps using the same named metrics.

## Metric governance

- Store timestamps in UTC and report in `Europe/Istanbul`.
- Daily/monthly periods use local calendar boundaries.
- Apply authorization and scope filters before aggregation.
- Use full calculation precision and round displayed values to two decimals.
- Do not mix question versions without explicit grouping.
- Do not apply unstated department weighting.
- True participation/response rate remains excluded until HIS integration provides an authoritative eligible-visit denominator.
- Common reasons use versioned patient-selected reason codes; no AI analysis or staff rewriting is allowed.

## Delivery and access

- A separate Worker runs daily and monthly jobs.
- Delivery uses an in-app notification, summary email without patient details, and secure dashboard link.
- The platform does not send an immediate email for every response.
- All report, response, and case exports apply backend permission/scope filters and generate audit events.
- Large exports require step-up authentication.

Open production/pilot gates:

- `[DECISION REQUIRED: DEC-018]` recipients, cutoff/schedule, email service, and sender;
- `[DECISION REQUIRED: DEC-019]` retry/backoff, recovery, escalation, and bounce handling;
- `[DECISION REQUIRED: DEC-020]` export thresholds, generation, expiry, watermark, and download controls;
- `[DECISION REQUIRED: DEC-021]` artifact retention and disposition;
- `[DECISION REQUIRED: DEC-030]` report-snapshot and generated-artifact lifecycle;
- `[DECISION REQUIRED: DEC-031]` multilingual/RTL print and report quality gates; and
- `[DECISION REQUIRED: DEC-032]` pilot accuracy and delivery-timeliness criteria.
