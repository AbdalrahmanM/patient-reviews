# Question Model

Supported question types are `RATING`, `FREE_TEXT`, and versioned `SINGLE_CHOICE`. Every question has a stable code, contiguous display order, required flag, optimistic version, and localized TR/AR/EN text.

Rating questions use the fixed Version 1 range 1–5 and require a label for every locale/value pair. Single-choice options are ordered, coded, localized, and may designate an `Other` option. Free-text questions have no options or rating configuration.

The approved hybrid patient flow readiness rule requires exactly six rating questions, one structured dissatisfaction-reason single-choice question with `Other`, and one designated free-text comment question. Reordering must contain each question exactly once. Stored managed content rejects control characters and markup delimiters; DTOs reject unknown fields and enforce bounded arrays and strings.
