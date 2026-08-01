# SRS Traceability Reconciliation

## Result

- Approval date: 2026-08-01
- Authoritative SRS total: **171 unique requirement identifiers across 23 families**
- Phase 1A/1B complete-design total: **171**
- UX-applicable/dispositioned total: **171**
- Missing identifiers: **none**
- Extra identifiers: **none**
- Duplicate coverage ranges: **none**

The reported 165 identifiers across 22 families was not an alternate UX-applicable inventory. It was a validation defect: the family-name matcher accepted letters and hyphens but not digits, so it failed to recognize the `I18N` segment. The six identifiers below were omitted from the count even though both Phase 1 matrices already mapped them.

## Six identifiers omitted by the erroneous count

| Identifier | UX disposition | Existing mapping evidence |
| --- | --- | --- |
| `NFR-I18N-001` | UX-applicable: Turkish, Arabic and English support | `DESIGN_TRACEABILITY_MATRIX.md` and `UX_TRACEABILITY_MATRIX.md` range `NFR-I18N-001`-`006` |
| `NFR-I18N-002` | UX-applicable: explicit patient language selection | Same complete range mapping |
| `NFR-I18N-003` | UX-applicable: no automatic browser-language detection in Version 1 | Same complete range mapping |
| `NFR-I18N-004` | UX-applicable: Arabic RTL behavior | Same complete range mapping |
| `NFR-I18N-005` | UX-applicable: managed translatable patient content | Same complete range mapping |
| `NFR-I18N-006` | UX-applicable: language, fallback, completeness and RTL production gate | Same complete range mapping; DEC-031 remains open |

No identifier is excluded from `UX_TRACEABILITY_MATRIX.md`. Pure platform/integration requirements remain included and explicitly dispositioned because their failures, states or constraints can affect presentation. Therefore the correct UX label is **171 requirements across 23 families**, not 165 across 22.

## Compared artifacts

- Authoritative inventory: `docs/phase-0/SRS_V1.md`
- Phase 1A/1B complete mapping: `DESIGN_TRACEABILITY_MATRIX.md`
- Phase 1C UX mapping: `UX_TRACEABILITY_MATRIX.md`
- Major-source cross-reference: `docs/TRACEABILITY_MATRIX.md`
- Acceptance evidence: `PHASE_1_ACCEPTANCE_CHECKLIST.md`
- Review evidence: `PHASE_1C_REVIEW_REPORT.md` and `PHASE_1_FINAL_REVIEW.md`

## Verification method

1. Extract identifiers matching `(?:FR|SEC|NFR)` requirement families from the authoritative SRS, allowing letters **and digits** inside every family segment.
2. Expand every inclusive range in each design matrix into individual identifiers.
3. Compare sets for missing and extra identifiers.
4. Count occurrences in the primary coverage ranges to detect duplicates independently of set comparison.
5. Group the authoritative identifiers by the family prefix before the three-digit sequence.

The corrected result is:

| Inventory | Unique IDs | Families | Missing | Extra | Duplicate coverage |
| --- | ---: | ---: | ---: | ---: | ---: |
| Authoritative SRS | 171 | 23 | n/a | n/a | 0 |
| Phase 1A/1B design matrix | 171 | 23 | 0 | 0 | 0 |
| Phase 1C UX matrix | 171 | 23 | 0 | 0 | 0 |

The reconciliation changes labels and validation logic only. It adds no requirement, weakens no requirement, and does not close DEC-031 or any other production/pilot gate.
