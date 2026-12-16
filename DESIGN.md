# Rex Wild UI · Tactile Editorial

Rex Wild UI expresses editorial order and physical feedback without turning every screen into a control panel. Pages should still look like what they are: a tool, an article, or a reading surface.

## Foundations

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

## Product recipe

The opt-in Product recipe (and the default on the Wild UI site) exposes structure with ink rules, squared control edges and a bold display tier; it is not the legacy vermilion Wild palette. Use the stronger outline for the first enclosing surface, not every nested card or table cell. The primary key has a single short, offset lip and travels in the same two axes (3px on desktop, 2px on touch); neutral physical buttons have a one-pixel lip; links and quiet tools stay flat. Single-line entries use a firmer stroke without a cast shadow; long writing surfaces and nested regions stay quiet. Persistent selection uses a distinct tint and a 4px structural marker, unrelated to the main action or the keyboard focus ring.

Keep the current density and field feedback contract: 36px compact, 40px comfortable, at least 44px on a coarse pointer. Override the Product brand and on-brand ink together, check them against each other in both schemes, and do not change error or selection to the brand color.

## Structured forms

- Separate stacked fields and supporting actions with at least .75rem of breathing room. Keep helper text with the field it explains. Dialog headers, scroll bodies and footers are separate readable groups, with room for the focus ring at the scroll edge.
- Composed number fields have one recessed rail. Supply an explicit unit and localized increment/decrement labels where appropriate. Steppers use shared ceramic press tokens and remain available by keyboard arrows; use at least 44px targets on touch. Keep the native number input available when styled steppers are not needed.

## Boundaries

`--rw-*` values are scoped CSS variables. `Theme` is a rendering boundary, not a global state store. `tokens.css` can also theme non-React surfaces. Product layouts, account flows, workbench state and billing must stay in applications. Do not copy an existing application's classes or font assets into the package.

For Wild, adjust `--rw-key-travel` on the theme boundary to keep the action rim and travel paired. Explicit `--rw-action-key-shadow`, `--rw-panel-edge` or `ThemeConfig.shadow` still override their own roles. The Wild overlay shadow (`--rw-overlay-shadow`) is independent of paper panels so an open menu can separate from a flat card.

The first release tests the shared primitives. Data tables, overlays, async widgets and framework adapters follow separately based on adoption evidence.

### Product contact

Only named interaction roles get structural key borders, rule lines or a short printed edge. Primary, secondary and compact actions keep their separate depths. Contact uses the inset mark rather than the static well, so release returns to the original face even on a selected item. Focus outlines, current-item marks, form validation and disabled states are independent. Touch mirrors pointer contact without taking over scrolling or activation; keep it clear on cancellation. On compact tables, preserve the existing pencil hit box and distinguish it from noninteractive rows. Prefer no motion but keep a visual contact cue in reduced-motion and forced-colors modes. Product-specific tokens reset at every Theme boundary.
