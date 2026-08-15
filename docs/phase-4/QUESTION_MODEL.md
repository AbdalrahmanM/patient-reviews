# Question Model

Supported question types are `RATING`, `FREE_TEXT`, and versioned `SINGLE_CHOICE`. Every question has a stable code, contiguous display order, required flag, optimistic version, and localized TR/AR/EN text.

Rating questions use the fixed Version 1 range 1–5 and require a label for every locale/value pair. Single-choice options are ordered, coded, localized, and may designate an `Other` option. Free-text questions have no options or rating configuration.

The original hybrid pilot template contains six rating questions, one structured dissatisfaction-reason single-choice question with `Other`, and one designated free-text comment question. The owner-approved August 2026 survey-administration correction removes that template shape as a publication blocker: any draft with at least one structurally valid, fully translated question can be published. Conditional low-rating policy requirements apply only when a conditional policy is configured. Single-choice questions require at least two fully localized options. Reordering must contain each question exactly once. Stored managed content rejects control characters and markup delimiters; DTOs reject unknown fields and enforce bounded arrays and strings.
