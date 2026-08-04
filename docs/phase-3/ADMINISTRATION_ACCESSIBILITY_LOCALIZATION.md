# Administration Accessibility and Localization

Phase 3C2 supplies complete Turkish, Arabic, and English administration dictionaries. Security machine codes remain exact and dates use `Intl.DateTimeFormat` with the active locale. The root locale layout owns `lang` and `dir`; Arabic uses RTL with logical inline properties and unchanged DOM/focus order.

Implemented accessibility controls include semantic headings and landmarks, skip links, visible focus, minimum control sizing, labelled inputs/selects, non-color status text, assertive errors, polite success/loading announcements, confirmation-dialog names/descriptions, Escape cancellation, focus containment/restoration, responsive structured lists instead of mandatory horizontal tables, and reduced-motion handling.

Automated tests cover headings, labels, Arabic document direction, localized states, dialog naming/focus/Escape, confirmation requirements, and non-color text statuses. Manual source review covers logical reading order and responsive behavior. This is implementation conformance evidence, not a claim of formal external WCAG certification. Final native translation, RTL, and assistive-technology approval remains governed by DEC-031.
