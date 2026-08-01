# Metric Dictionary - Version 1

## Document control

- Status: Approved Version 1 baseline
- Approval date: 2026-08-01
- Governing decisions: DEC-007, DEC-011, DEC-014, DEC-015
- Reporting delivery and artifact production gates remain open under DEC-018 through DEC-021 and DEC-030 through DEC-032.

## Global calculation rules

- Store timestamps in UTC.
- Interpret reports in `Europe/Istanbul`.
- Daily periods use local calendar-day boundaries; monthly periods use local calendar-month boundaries.
- Apply permission and data-scope filters before aggregation.
- Exclude test and rejected responses from accepted-response metrics.
- Use full precision for calculations and round displayed values to two decimal places.
- Do not weight one department differently from another unless an explicitly named future metric requires it.
- Do not mix question versions in question-level metrics without explicit version grouping.
- True patient participation/response rate is excluded until HIS integration supplies an authoritative eligible-visit denominator.

## Response metrics

| Metric | Approved definition |
| --- | --- |
| `response_count` | Count accepted, non-test, non-rejected survey responses in the selected authorized scope and period. |
| `response_overall_score` | Arithmetic mean of the required rating answers inside one accepted response. |
| `overall_satisfaction_score` | Arithmetic mean of `response_overall_score` values in the selected authorized scope and period. |
| `question_average` | Arithmetic mean of answers to one exact question version in the selected authorized scope and period. |
| `top_box_rate` | Accepted responses whose `response_overall_score` is at least 4.0 divided by accepted responses in the selected authorized scope and period. |
| `low_rating_rate` | Accepted responses containing at least one rating at or below 3 divided by accepted responses in the selected authorized scope and period. |

For a zero denominator, the metric result is `null`/not available, not zero. Star distribution groups accepted required rating answers by their exact 1-5 value and always identifies the survey/question-version grouping used.

## Case metrics

| Metric | Approved definition |
| --- | --- |
| `open_cases` | Cases in `NEW`, `IN_REVIEW`, `CONTACT_PENDING`, `CONTACTED`, or `REOPENED` at the report cutoff. |
| `resolved_cases` | Cases in `RESOLVED` at the report cutoff. |
| `closed_cases` | Cases in `CLOSED` at the report cutoff. |
| `closure_rate` | Cases created in the selected period that are `CLOSED` by the report cutoff divided by cases created in that period. |
| `average_resolution_time` | Average elapsed time from case creation to `resolved_at` for cases resolved in the selected period. |

For a zero denominator or no qualifying resolved cases, the metric result is `null`/not available.

## Required report mappings

- Daily average rating uses `overall_satisfaction_score`.
- Daily low-rating case count counts the one case created per qualifying response.
- Open/closed displays use `open_cases` and `closed_cases`; `resolved_cases` remains separately visible where required.
- The lowest-average question uses `question_average` grouped by exact question version.
- The source's 4-5 percentage is reported as `top_box_rate` under this Version 1 definition.
- The source's 1-3/low-rating percentage is reported as `low_rating_rate` under this Version 1 definition.
- Department, location/floor, weekly, monthly, heatmap, and previous-period comparisons apply the same named metric after authorization/scope filtering and period grouping; they do not introduce alternate formulas.
- Cases by priority count cases by `MEDIUM`, `HIGH`, and `CRITICAL`.

## Common dissatisfaction reasons

- Use the approved patient-facing structured reason question when any rating is at or below 3.
- The structured reason is separate from, and does not replace, the mandatory free-text explanation.
- Reason choices are `SUPER_ADMIN`-managed, translated, versioned survey content and include an `Other` option.
- Selected reason codes are stored with the response and its case.
- Common-reason reporting counts selected reason codes within the authorized scope and period and groups by the exact taxonomy/survey version.
- No AI analysis is used, and staff do not silently alter the patient's original comment.
