# Responsive Behavior - Version 1

## Viewport classes

These are design review classes, not CSS breakpoints.

| Class | Intended behavior |
| --- | --- |
| Small mobile | Narrow single column; no horizontal patient scrolling; controls full width; staff data as cards |
| Standard mobile | Single patient column; compact but 44x44 targets; staff drawer navigation/filters |
| Large mobile | Same reading order with modest spacing; never introduce a second patient column |
| Landscape mobile | Preserve vertical reading flow; avoid fixed/sticky regions that consume height; staff cards may use two metadata columns |
| Tablet portrait | Patient column centered; staff off-canvas navigation, filter drawer and stacked content |
| Tablet landscape | Staff collapsible rail, two-region dashboard where reading order remains logical |
| Small laptop | Collapsible sidebar; tables/charts sized to primary task; filters wrap or use drawer |
| Standard desktop | Persistent sidebar, page header, filter bar, responsive grid and full accessible tables |
| Large desktop | Limit line length and chart width; use whitespace/additional comparison columns, not inflated text density |
| Print | Dedicated paged layout with no navigation/interactive chrome; scope/filter/confidentiality metadata repeated |

## Pattern behavior

| Pattern | Responsive rule |
| --- | --- |
| Patient page width | Single readable centered column at all viewports; full-width on small mobile with safe page padding. |
| Patient rating | Five large choices fit only when targets and labels remain legible; otherwise wrap/use an accessible stacked segmented choice without changing 1-5 meaning. Never horizontal-scroll ratings. |
| Conditional fields | Insert directly after the triggering rating group/section; use full width; scroll/focus indicators never hide mandatory requirements. |
| Staff sidebar/top bar | Persistent/collapsible desktop; rail tablet landscape; labeled drawer tablet portrait/mobile. Top bar retains menu, safe scope, notifications and session menu. |
| Mobile staff navigation | Off-canvas focus-managed drawer; no separate mobile application or reduced authorization policy. |
| Tables | Desktop semantic tables; horizontal overflow only inside a labeled staff data region when essential. Preserve first/context column; provide card or column chooser at narrow/zoomed views. |
| Table-to-card | Each card repeats row label/context and field labels; sorting/pagination/result count remain accessible. Never transform audit/export data into unlabeled text. |
| Filters | Desktop wrap in filter bar; tablet/mobile drawer. Applied filters and Clear remain visible outside drawer; server supplies only authorized values. |
| Charts/heatmaps | Resize without clipped labels; fewer simultaneous series on narrow screens via accessible selection; always include summary and data table. Heatmap becomes labeled list/table at mobile/large zoom. |
| Dialogs | Short confirmation/step-up only; nearly full-width mobile with safe margins and scrollable content; buttons remain visible without trapping content. |
| Drawers | Navigation/filters/context only; full-height mobile, bounded desktop; no nested drawers; focus restored. |
| Forms | One column mobile; related short fields may form two columns at tablet/desktop; labels/help/errors remain adjacent. |
| Sticky actions | Allowed only when they do not obscure focus, errors, keyboard or large text; revert to normal flow at small height/large zoom. |
| Export actions | Collapse into labeled action menu/drawer on narrow screens; permission and scope unchanged; step-up return preserves format/filters safely. |
| Loading skeletons | Match the eventual responsive geometry; announce one loading status and avoid layout shift. |

## Language, zoom and input behavior

- Long Turkish labels wrap without ellipsis when they control actions or validation.
- Arabic mirrors inline layout and directional navigation; data/rating semantics, numerals, logos and universal icons remain meaningful rather than mechanically mirrored.
- English receives identical content hierarchy and states.
- Large text and 200% zoom preserve all content and functions. Patient pages have no two-dimensional scrolling. Staff tables may use a contained horizontal data region only when the labeled card alternative cannot preserve comparison meaning.
- Touch targets are at least 44 by 44 CSS pixels with spacing that prevents accidental choice.
- Keyboard focus follows logical content order independent of visual rearrangement. Reflow never changes the backend-authorized scope.

## Slow network and offline

Essential patient copy/questions load before nonessential branding. Loading, reconnecting and retry status are announced; answers are preserved during recoverable failure. Offline does not imply queued acceptance. Staff dashboards show stale/partial timestamps and keep export/report actions disabled until prerequisites are authoritative.

## Acceptance review

Review all patient screens on every mobile class, Arabic/TR/EN, large text, landscape, keyboard and slow network. Review each staff role at tablet portrait/landscape, laptop, desktop, 200% zoom, card/table transformations, filter drawer, chart/table alternative and print. No viewport may expose a command, count or scope value unauthorized in another viewport.
