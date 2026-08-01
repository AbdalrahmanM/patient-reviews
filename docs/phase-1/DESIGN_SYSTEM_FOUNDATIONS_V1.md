# Design System Foundations - Version 1

## Scope

This is an implementation-neutral design foundation. It defines semantic roles and behavior, not CSS, component code, package choice or final hospital brand values. Final logo files, hospital imagery, brand colors and typography approval are `NON_BLOCKING_REFINEMENT` dependencies unless a future owner decision changes that status.

## Brand and imagery boundaries

- Use only an approved hospital logo asset, with documented minimum size, clear space, light/dark variant and accessible alternative text. Do not reconstruct or recolor it.
- Patient pages use little or no decorative imagery to protect speed, calm and privacy. Never use identifiable patient imagery without formal approval.
- Reports reserve a logo region but remain valid without a logo. Branding must never obscure confidentiality, scope, filters or content.
- Do not invent final brand hex values. Until approved, review prototypes using neutral accessible placeholders bound to semantic tokens.

## Semantic token model

| Family | Required names / intent |
| --- | --- |
| Brand | `color.brand.primary`, `color.brand.secondary` - approved identity accents only |
| Surfaces | `color.surface.default`, `color.surface.elevated`, `color.surface.subtle`, `color.surface.inverse` |
| Text/border | `color.text.primary`, `color.text.secondary`, `color.text.inverse`, `color.border.default`, `color.border.strong` |
| Focus/status | `color.focus.ring`, `color.status.success`, `color.status.info`, `color.status.warning`, `color.status.critical` |
| Priority | `color.priority.medium`, `color.priority.high`, `color.priority.critical` paired with text/icon/pattern |
| State | semantic tokens for hover, selected, disabled, read-only, skeleton and backdrop; none may encode meaning alone |

Final values must meet WCAG 2.2 AA contrast in every state. Status tokens must not reuse brand meaning ambiguously.

## Foundations

| Foundation | Version 1 rule |
| --- | --- |
| Typography | Semantic hierarchy: page title, section, subsection, body, label, help, metadata. Use readable system-safe fallbacks pending approval; never rely on size alone for hierarchy. Arabic font must support glyph shaping and diacritics. |
| Spacing | A named base-unit scale with compact, standard and spacious steps. Patient forms use generous vertical rhythm; staff tables may use approved density modes without shrinking targets. |
| Grid | Patient content uses a single centered column. Staff screens use responsive content/grid regions; reading order remains DOM/logical order. |
| Radius | Small/medium/large semantic roles; restrained clinical presentation; status is never communicated by shape alone. |
| Shadows | Used only to indicate elevation for menus, drawers and dialogs; borders/contrast remain sufficient without shadows. |
| Borders | Default, strong, error and focus roles; error border is paired with text/icon. |
| Icons | Familiar, labeled when meaning is not obvious, decorative icons hidden from assistive technology; mirror directional icons in RTL, not universal symbols. |
| Touch targets | Target at least 44 by 44 CSS pixels; rating choices use comfortable separated targets. |
| Focus | Highly visible `color.focus.ring`, not clipped, distinct from selection/error, works in high contrast. |
| Keyboard | Logical tab order; Enter/Space activation; arrows where composite-widget pattern requires; Escape closes transient layers and returns focus. |
| Motion | Short, functional and optional; respect reduced-motion; never depend on animation for status or focus. |
| Contrast | WCAG 2.2 AA target for text and meaningful non-text controls; verify all status/chart combinations. |

## Status and classification patterns

- **Case priority:** `MEDIUM`, `HIGH`, `CRITICAL` use label + icon/shape + semantic color; never color only.
- **Case status:** exact lifecycle labels `NEW`, `IN_REVIEW`, `CONTACT_PENDING`, `CONTACTED`, `RESOLVED`, `CLOSED`, `REOPENED`; include human-readable localized label and machine-stable meaning.
- **Complaint classification:** separate badge/section from case priority/status, with “not classified” as neutral, never inferred from low rating.
- **Sensitive data:** masked value and “Masked” label by default; temporary decrypted state has persistent warning, expiry/close action and no print/export path.

## Component foundations

| Component/pattern | Rule |
| --- | --- |
| Star rating | Five clearly labeled choices with group question/legend; keyboard and screen-reader operable; selected value announced as “n of 5”; no tiny icons; value can be changed. |
| Text input/textarea | Persistent label, optional/required text, length requirements before entry, remaining/used count where helpful, associated help/error; never placeholder-only. |
| Phone input | Appears only after contact request; locale-friendly entry with explicit country-code guidance; backend remains authoritative; no phone in URLs/logs. |
| Select/combobox | Scope-filtered options, accessible name/status, keyboard operation, no out-of-scope values; native/select-like pattern preferred for simple choices. |
| Choice controls | Radio for single choice, checkbox for independent choices; entire label is target; Other reveals its governed follow-up if configured without replacing mandatory free text. |
| Buttons | One primary action per region; labels use verbs; loading preserves label meaning; destructive actions distinct and confirmed. |
| Banners/alerts | Persistent page-level information for session, stale, partial and forbidden states; correct live-region urgency; no automatic focus except validation summary/task-critical transition. |
| Tooltips | Supplementary only, never sole source of essential instructions; keyboard/focus dismissible. |
| Dialogs | Only short confirmation/step-up; labeled, described, focus trapped/restored, Escape unless unsafe, no complex multi-page form. |
| Drawers | Filters/mobile navigation/contextual detail; focus managed; content remains reachable at zoom; no nested drawers. |
| Loading skeleton | Mirrors layout, is not announced repeatedly, paired with a concise loading status; never resembles actual data enough to mislead. |
| Empty/no results | Explain whether there is no data or filters found none; offer authorized next action; never imply inaccessible data exists. |
| Warning/destructive confirmation | State consequence, affected safe entity, reversibility and required evidence. User must explicitly confirm; typed confirmation is reserved for exceptional risk. |
| Tables | Captions, headers, sortable state, pagination/status, comfortable default density; horizontal scrolling only in staff data regions with frozen context and non-table alternative at zoom/mobile. |
| Charts/heatmaps | Title, metric/period/scope, accessible summary and data table; non-color encodings, readable labels, null distinguished from zero; tooltip not sole access. |

## Arabic RTL mirroring

- Set page/region direction from managed locale; align text and form flow to the inline start.
- Mirror navigation arrows, drawers, breadcrumbs and directional progress where semantic; do not mirror numerals, rating order meaning, logos or universal media/status symbols.
- Keep telephone and mixed LTR tokens isolated with correct bidirectional behavior.
- Screen-reader/DOM order follows logical reading order, not a visual reversal produced only by styling.

## Governance checks

Before implementation, token names, component states and accessibility rules are approved as a logical system. Before production, DEC-031 supplies translation/RTL/print approval and the owner supplies final branding assets/values. No placeholder color, typeface or image becomes an approved hospital brand by implementation.
