# Survey Administration UX

## Classification and scope

- **Source requirement:** staff can administer reusable surveys through the protected localized dashboard; backend authorization remains authoritative.
- **Approved implementation evidence:** `/[locale]/staff/surveys`, `/new`, detail, and version routes use the Phase 4A API, bounded results, allowlisted category/status filters, opaque references, and optimistic versions.
- **Recommendation:** conduct native-language and hospital usability review before production use.
- **[DECISION REQUIRED]:** production translations and final RTL acceptance remain governed by DEC-031.

The list presents category, lifecycle, draft, and latest published version. It includes search, bounded filtering, empty/loading/error states, and a create action. The protected shell verifies the real server session; client visibility is never an authorization decision.

Drafts are editable. Published and withdrawn versions are visibly read-only. A published version may be copied into a new draft through the versioned API; the published source remains immutable.
