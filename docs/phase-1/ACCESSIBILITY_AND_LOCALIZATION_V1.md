# Accessibility and Localization - Version 1

## Target

The design target is WCAG 2.2 Level AA for patient, staff, generated report and print experiences. Conformance is not claimed in Phase 1; implementation requires automated and manual evidence. DEC-031 remains the production approval gate for translation completeness, native review, fallback, RTL, accessibility and print quality.

## Accessibility contract

| Concern | Required design behavior |
| --- | --- |
| Semantics/landmarks | One main landmark, purposeful header/nav/footer, native controls where suitable, semantic lists/tables/forms; no clickable generic containers. |
| Headings | One descriptive page heading; levels never skip for visual styling; conditional sections have descriptive headings. |
| Keyboard/focus | All actions operable; visible unclipped focus; logical order; no keyboard trap; focus returns from dialog/drawer/step-up. |
| Accessible names | Name, role, state and value match visible label; repeated actions include safe context; decorative icons hidden. |
| Star rating | Labeled group with five choices; selected value announced “n of 5”; arrows/direct selection supported according to chosen radio pattern; no color-only state. |
| Errors | Validation summary links to fields; inline error is programmatically associated; focus summary after failed submit; preserve correctable input. |
| Status | Polite live status for loading/reconnecting/submitting; assertive only for urgent blocking failure; success announced once. Skeletons are hidden from accessibility tree. |
| Dialog/drawer | Programmatic label/description, focus trap, Escape when safe, background inert, focus restoration; no complex workflow in confirmation dialog. |
| Timeout/session | Warn accessibly when policy permits; state consequence and extend/sign-in actions. Expiry clears sensitive content and focuses new page heading. |
| Contrast/color | WCAG AA contrast for text/control boundaries/focus; text/icon/pattern accompanies color for errors, priority, status and charts. |
| Motion | Respect reduced motion; no essential information conveyed only by motion; no unexpected animation. |
| Resize/zoom | Text resize and 200% zoom preserve content/function; patient path has no horizontal scrolling; no clipped controls/errors. |
| Touch/pointer | At least 44x44 targets; adequate separation; alternative to drag and path-based gestures. |
| Charts/heatmaps | Descriptive title, metric/period/scope, accessible summary and equivalent data table; keyboard-accessible controls; null distinct from zero. |
| Data tables | Caption, header associations, sort state, pagination/result status; repeated headers in print; card transformation retains labels. |
| Print | Logical reading order, visible links/context, sufficient contrast, repeated headers, alternatives for charts and no reliance on interactive tooltip. |

## Localization contract

| Topic | Rule |
| --- | --- |
| Turkish / Arabic / English | Complete functional parity for content, validation, status, help, privacy/legal notices, reports and print. |
| Arabic RTL | Page/regions use RTL; logical DOM/screen-reader order follows Arabic reading order; directional UI mirrors semantically; numerals, ratings, logos and universal symbols do not blindly mirror. |
| Date/time | User-facing report periods use locale formatting and `Europe/Istanbul`; administrative evidence may display UTC when necessary, labeled explicitly. Never show an ambiguous unlabeled timestamp. |
| Numbers/percentages | Locale-aware separators/digits as approved; metric value uses full precision internally and two-decimal display; percentage sign placement localized. |
| Phone | Accept locale-friendly entry; normalize server-side to E.164; display guidance and masked form using bidi isolation; never infer scope from country formatting. |
| Pluralization | Use locale-aware message rules; never concatenate translated fragments. |
| Expansion/truncation | Design for longer Turkish/English and Arabic shaping; wrap essential labels/messages; do not truncate validation, actions, status or scope. |
| Fallback | Required patient content must not silently fall back across languages. Exact publication fallback/completeness is DEC-031; unavailable required translation blocks readiness. |
| Mixed direction | Isolate case numbers, timestamps, phone, URLs and Latin codes inside Arabic text using semantic bidi handling. Internal IDs are not patient content. |
| Unicode | Preserve safely submitted original text; validate using NFC and approved whitespace/word rules; render combining marks and emoji safely; protect against spoofing/control-character abuse. |
| Errors | Localized, privacy-safe, actionable, no internal IDs/stack/department existence. Server stable codes map to managed copy. |
| Legal notice | Versioned by locale; contact evidence records locale, notice version, survey version, purpose and timestamp. Link remains accessible without losing form state. |

## Objective acceptance checks

| Check ID | Pass condition | Planned evidence |
| --- | --- | --- |
| `AX-001` | Every page has valid landmarks and heading hierarchy | Automated DOM audit + manual outline |
| `AX-002` | Entire patient/staff critical flow completes keyboard-only with visible focus and no trap | Manual/E2E for TR/AR/EN |
| `AX-003` | Rating exposes question, 1-5 choices, selected value and change behavior to screen readers | NVDA/JAWS/VoiceOver matrix |
| `AX-004` | Failed validation focuses linked summary and each error is associated; input preserved | Patient E2E, server-error mapping |
| `AX-005` | Loading, submitting, success, retry and session expiry are announced once with correct priority | Screen-reader/fault test |
| `AX-006` | Dialogs/drawers/step-up trap and restore focus correctly | Keyboard E2E |
| `AX-007` | Text/control/focus/status/chart combinations meet AA and meaning survives grayscale | Contrast automation + manual review |
| `AX-008` | At 200% zoom and large text, patient flow has no horizontal scroll or lost function | Browser/device matrix |
| `AX-009` | Targets meet 44x44 and rating choices avoid accidental activation | Measurement/pointer test |
| `AX-010` | Every chart/heatmap has equivalent labeled table/summary and null is not zero | Accessibility tree/content review |
| `AX-011` | TR/AR/EN screen/state inventory is complete with no hard-coded patient copy | Locale coverage/pseudo-localization |
| `AX-012` | Arabic visual direction, focus order, screen-reader order, mixed-direction values and print are correct | Native Arabic reviewer + AT/PDF review |
| `AX-013` | Long Turkish labels wrap without losing action/state meaning | Pseudo/real-content visual review |
| `AX-014` | Print/PDF preserves reading order, headings, tables, scope, confidentiality and chart alternatives | Rendered artifact review |
| `AX-015` | Reduced-motion setting removes nonessential transitions without losing status | OS/browser preference test |

Production release additionally requires named native-language/content approvers and the DEC-031 evidence set. Automatic browser-language detection remains outside Version 1.
