# Case Authorization

The protected API uses canonical permissions, active assignment periods, explicit-deny precedence, database scope filtering, and doctor-data eligibility. Doctor cases require the existing doctor visibility policy. Non-global lists are constrained by persisted assignment scopes; client-supplied roles and scopes are never trusted.
