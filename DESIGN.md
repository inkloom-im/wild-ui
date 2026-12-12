# Rex Wild UI · Tactile Editorial

Rex Wild UI expresses editorial order and physical feedback without turning every screen into a control panel. Pages should still look like what they are: a tool, an article, or a reading surface.

## Foundations

- Paper and ceramic in light mode; matte charcoal in dark mode. Use ink for structure and vermilion for the main action. Semantic color communicates status and never replaces a label.
- Three independent intensity settings: **restrained** uses 6px corners and shallow depth, **standard** uses 2px corners and a slight bevel, **wild** uses 3px corners, a confident 2px frame, and short bottom rims on actionable surfaces. Light/dark changes color, not intensity.
- Wild mode distinguishes raised keycaps from recessed inputs and tracks. Use a single outer frame and keep interior segments flat. Wild status badges use a shared fine outline and a small square state marker; the neutral text stays readable, with no lifted shadow or press state. Skeletons do not mimic clickable controls.
- Use bold editorial hierarchy and tabular mono for metadata. Keep long prose calm and do not fetch fonts by default.
- Keep static cards calm; reserve visible depth and press feedback for actions, including navigation tiles. A selected segment is an inverse block recessed into the shared rail. In Wild, unselected segments use a shallow ceramic bevel without individual heavy borders or layout shifts. A Wild switch uses a single recessed rail, a raised ceramic thumb and small on/off marks. Thumb travel derives from the track dimensions.
- Components use native elements for keyboard behavior, form values and labels. Keep a real focus outline, a visible border, accessible invalid states, and an explicit disabled state. Dark mode and reduced motion are part of every implementation.

- Use spacing and role labels to group chat prose; do not add an ornamental side rail. Use lines only when they communicate a real boundary or state.

## Structured forms

- Separate stacked fields and supporting actions with at least .75rem of breathing room. Keep helper text with the field it explains. Dialog headers, scroll bodies and footers are separate readable groups, with room for the focus ring at the scroll edge.
- Composed number fields have one recessed rail. Supply an explicit unit and localized increment/decrement labels where appropriate. Steppers use shared ceramic press tokens and remain available by keyboard arrows; use at least 44px targets on touch. Keep the native number input available when styled steppers are not needed.

## Boundaries

`--rw-*` values are scoped CSS variables. `Theme` is a rendering boundary, not a global state store. `tokens.css` can also theme non-React surfaces. Product layouts, account flows, workbench state and billing must stay in applications. Do not copy an existing application's classes or font assets into the package.

The first release tests the shared primitives. Data tables, overlays, async widgets and framework adapters follow separately based on adoption evidence.
