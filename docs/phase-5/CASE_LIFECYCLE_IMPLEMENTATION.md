# Case Lifecycle Implementation

Implemented states and edges exactly match `CASE_LIFECYCLE_V1.md`. Close requires a resolution summary; reopen requires a reason. Commands use expected-version compare-and-update, append `CaseActivity`, and atomically append audit/integration-outbox evidence. Assignment/contact/note/classification operations remain unavailable unless separately implemented under their governed permissions.
