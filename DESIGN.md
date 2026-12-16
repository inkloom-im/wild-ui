# Rex Wild UI · Tactile Editorial

Rex Wild UI expresses editorial order and physical feedback without turning every screen into a control panel. Pages should still look like what they are: a tool, an article, or a reading surface.

## Foundations · Classic recipe

- Warm paper and brighter porcelain in light mode, charcoal paper and ceramic in dark mode. The grid belongs to the work surface. Reading panels sit on paper, raised keys use the ceramic face, and a recessed rail sits below both. Use ink for outlines and vermilion for the main action.
- Three independent intensity settings: **restrained** uses 6px corners and shallow depth, **standard** uses 2px corners and a slight bevel, **wild** uses 4px corners, a confident ink frame (2px, or 1px on coarse pointers), and short bottom rims on actionable surfaces. Light/dark changes color, not intensity.
- Wild mode uses one hard 2px rim on raised action keys (1px on coarse pointers), a 1px rim on smaller controls, and one inset line for inputs, tracks and the prompt composer. Default paper panels use a muted 1px edge on desktop and just a border on touch; reserve a short, soft shadow for overlays. Use a single outer frame and keep idle segments flat. Flat Wild status badges use a fine outline and a small square state marker.
- Use secondary and outline faces for ordinary actions, danger for destructive actions, and quiet faces for compact tools. Ordinary text keys share the same rim in Wild mode, whether selected, disabled, hovered, or opening a menu. Only active contact compresses the rim. Disabled keys keep their shape and communicate unavailability without movement. Shared toolbars use one minimum key height; icon-only keys, inset controls, and comparison demos can intentionally use another size. Reserve ghost and link variants for flat affordances.
- Persistent selection on a standalone action changes the face while keeping its rim. Only contact depresses the key. Disabled action keys use a muted face and a short rim. Panel shadow offsets are independent of key travel.
- In Wild, file trees and the documentation index use flat paper rows. Indent guides mark nesting. Selection receives a small rim and an expanded folder settles into the paper. Charts and traces use recessed, aligned rails with explicit ticks and values.
- Use bold editorial hierarchy and tabular mono for metadata. Keep long prose calm and do not fetch fonts by default.
- Keep static cards calm and reserve visible depth for actions. A selected segment or tab rises from a shared recessed rail. Idle options stay flush with the rail. Switches and sliders use a porcelain thumb in a recessed track. Thumb travel derives from the track dimensions.
- A reading disclosure uses one paper frame, a settled header and a light divider above its details. A citation uses a small porcelain pill. Menus use a porcelain tray with an inset rim on contact and a vermilion highlight. A floating notification uses ink with a vermilion outline.
- Components use native elements for keyboard behavior, form values and labels. Keep a real focus outline, a visible border, accessible invalid states, and an explicit disabled state. Dark mode and reduced motion are part of every implementation.

- Use spacing and role labels to group chat prose; do not add an ornamental side rail. Use lines only when they communicate a real boundary or state.

## Product recipe · the Wild UI website

**Design principle: Classic Neo-Brutalism (Quaily Wild) — crisp ink rules, flat printed surfaces and hard offset shadows.** Product is the public site's default recipe and can also be explicitly selected by consumers. The Classic recipe still follows the foundations above. Both honor the chosen scheme, density and intensity; the rules below describe Product at Wild intensity unless stated otherwise.

### Color, type and rhythm

- Use pure white paper and surface, newsprint recesses, and one ink black for rules. In light mode: canvas/paper/surface `#FFFFFF`, sidebar/recess `#F4F3EE`, ink/strong/outline/frame/primary-edge `#111111`, muted `#4A4A4A`, grid `#BDBBB4`, focus `#111111`, brand yellow `#FFD43B` with `#111111` ink, selection wash `#FFF9DB` with `#111111` ink and edge. In dark mode: canvas `#111111`, paper `#1A1A18`, surface `#1F1F1C`, sidebar `#171715`, recess/field readonly `#262622`, field face `#171715`, ink `#FFFFFF`, strong/outline/frame `#F4F3EE`, muted `#C8C6BE`, grid `#4A4A44`, focus/brand `#FFD43B`, selection `#38300E` with `#FFF3BF` ink and `#FFD43B` edge. Status roles stay independent: danger `#9B1C1C` / `#FCA5A5`, success `#166534` / `#86EFAC`, warning `#92400E` / `#FCD34D`, info `#1D4ED8` / `#93C5FD`.
- Corners are square: `0px` radius for controls, choices and dialogs at Wild. Borders are crisp `2px` ink; panels and cards use `4px 4px 0` hard offset shadows, overlays `6px 6px 0`, primary actions `3px 3px 0` (coarse pointer `2px 2px 0`), and secondary actions `3px 3px 0` (coarse `2px 2px 0`). Nested cards keep a `1px` inset. Inputs, textareas, selects and switch tracks are flat (`box-shadow: none`) with `2px solid` ink edges.
- Type uses the CJK-friendly sans stack for controls and reading (`"Noto Sans CJK SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", Inter, system-ui, sans-serif`), the CJK serif stack for editorial display (`"Noto Serif CJK SC", "Source Han Serif SC", "Songti SC", Georgia, serif`), and tabular monospace for counts, labels and code. Do not shrink text or yank baselines to squeeze in a control. Label icon-only actions. Keep body copy around the site's 70-character measure.
- Align a toolbar to one height: 36px compact, 40px comfortable, at least 44px on coarse pointers. Use 4/8/12/16/24px spacing steps (ink, label/field, control group, panel interior, section), not ad-hoc offsets. Keep field labels and helpers attached. Allow wrapping by intact groups when narrow, especially in translated navigation. Keep the dense-cell pencil and calendar-day sizes when growing them would collide with adjacent targets.

### Voice

A short product line: **有棱角的 React 组件，按下有回弹。** Lead with what the page lets someone do (browse components, inspect code, send a draft); use compact nouns for headings and direct verbs for actions. Keep UI prose measured and concrete. Name the result and the way forward in empty, error and disabled states rather than shouting with color.

### Surface and interaction roles

| Role | At rest | Response and persistent state |
| --- | --- | --- |
| **Reading surface / static card / data** | White paper on the canvas, `2px` ink frame and `4px 4px 0` hard shadow; a nested card uses a `1px` inset edge. Recessed strip and sidebar roles use `#F4F3EE` (`#262622` / `#171715` dark). | Do not respond to hover or look disabled just because there is no action. |
| **Primary action** | Brand yellow face, ink text and one hard diagonal lip `3px 3px 0` (`2px 2px 0` on coarse pointers). Prefer one primary action per task area. | Hover deepens the yellow with a 90/10 ink mix; pressing travels `(3px, 3px)` (`2px, 2px` touch) into an inset contact shadow and restores on cancel. Disabled stays flat with a recessed neutral face. |
| **Secondary / compact action / entry card** | White face or transparent outline, `2px` ink frame, and one diagonal neutral rim `3px 3px 0` (`2px 2px 0` coarse) for framed buttons. Quiet and dense query commands stay flush. | Hover uses the `#FFF9DB` selection wash with ink text; press travels diagonally with an inset contact edge; release returns the printed rim. |
| **Navigation / tabs / filters / pagination / toggle** | A shared ink-framed rail in the recess color; individual faces stay flat. Top navigation is a single framed group; links have no individual shadow. | Current gets the `#FFF9DB` wash (`#38300E` dark) with a `4px` edge rail/marker; hover uses selection or recess; contact uses the inset mark; focus is a separate `2px` outline with offset. |
| **Clickable list / tree / table actions** | Signal only the real action: a row face, disclosure glyph, handle or pencil. Preserve columns, indentation and layout. | Hover and contact never reflow the row or move its neighbors. Use a shallow inset edge across the interactive surface. Keep selection legible and recovery stable while scrolling or cancelling. |
| **Editable fields** | White field face (`#171715` dark), `2px solid` ink edge, zero shadow. Readonly and disabled use the recess face and muted ink. | Hover and focus keep the `2px` outline and offset; invalid keeps danger border and outline in both schemes. Never erase the error to show focus. |
| **Checked choices / switches** | Flat `2px` ink-bordered boxes and tracks; checked checkbox, radio dot and active switch use the brand yellow `#FFD43B` face, ink border and ink check/indicator. | Focus rings remain visible around the control; contact uses an inset shadow; disabled controls do not show contact. |
| **Menus / dialogs / drawers / notifications** | Raised paper plane with `2px` ink frame, square corners, `6px 6px 0` hard overlay shadow and a `4px` top accent. | A menu item can use a shallow inset; an open trigger remains distinguishable from a focused or depressed trigger. Put focus inside the right surface and restore it on close. |
| **Ordinary text links** | Recognizable underlined copy links, no key face. | Keep conventional link behavior and focus. Do not restyle prose links as buttons. |

**Keep the palette disciplined: white paper, newsprint recesses, ink rules, one yellow action, one pale-yellow selection wash, and hard offset shadows only where an action or card needs printed depth.** State cannot depend on hue, hover, or animation alone. Keyboard focus stays distinguishable from selection and errors; disabled controls do not depress. Finger contact mirrors pointer contact without committing on touch start or interfering with scroll; cancellation restores the prior face. Reduced-motion users still see a state change without travel; forced colors keeps borders, marks and focus visible.

Calibrate on real existing routes: the home and docs index, a component specimen, AI Elements, and table, toolbar and tree patterns. Compare the same content in light/dark and at mobile/tablet/desktop, checking alignment, clipping, distinctly styled rest/hover/contact/selected/focus/disabled, and click/cancel/keyboard behavior. A single component screenshot is not site acceptance.

## Structured forms

- Separate stacked fields and supporting actions with at least .75rem of breathing room. Keep helper text with the field it explains. Dialog headers, scroll bodies and footers are separate readable groups, with room for the focus ring at the scroll edge.
- Composed number fields have one recessed rail. Supply an explicit unit and localized increment/decrement labels where appropriate. Steppers use shared ceramic press tokens and remain available by keyboard arrows; use at least 44px targets on touch. Keep the native number input available when styled steppers are not needed.

## Boundaries

`--rw-*` values are scoped CSS variables. `Theme` is a rendering boundary, not a global state store. `tokens.css` can also theme non-React surfaces. Product layouts, account flows, workbench state and billing must stay in applications. Do not copy an existing application's classes or font assets into the package.

For Wild, adjust `--rw-key-travel` on the theme boundary to keep the action rim and travel paired. Explicit `--rw-action-key-shadow`, `--rw-panel-edge` or `ThemeConfig.shadow` still override their own roles. The Wild overlay shadow (`--rw-overlay-shadow`) is independent of paper panels so an open menu can separate from a flat card.

The first release tests the shared primitives. Data tables, overlays, async widgets and framework adapters follow separately based on adoption evidence.

### Product contact

Only named interaction roles get structural key borders, rule lines or a short printed edge. Primary, secondary and compact actions keep their separate depths. Contact uses the inset mark rather than the static well, so release returns to the original face even on a selected item. Focus outlines, current-item marks, form validation and disabled states are independent. Touch mirrors pointer contact without taking over scrolling or activation; keep it clear on cancellation. On compact tables, preserve the existing pencil hit box and distinguish it from noninteractive rows. Prefer no motion but keep a visual contact cue in reduced-motion and forced-colors modes. Product-specific tokens reset at every Theme boundary.
