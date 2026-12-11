# Motion contract

Buttons and action links share a physical press: 1.5px downward, 70ms, with a restrained return and no bounce. A pressed button also changes its shadow, so no motion is needed to understand its state. Switch and segmented values change immediately. In Wild, the switch thumb slides within its rail in 145ms. A single 190ms contact effect lightly compresses the thumb near the stop and settles without overshoot. It does not play on mount, or with reduced motion or forced colors. Skeletons sweep twice (1.15s each) and then rest. Reduced motion, forced colors, and the explicit static option show the same placeholder without a sweep. In `prefers-reduced-motion: reduce`, the press does not move or animate. Avoid hiding keyboard focus during any transition.

## Dropdowns

The themed Select and Combobox enter over 150ms from 4px toward the trigger, and exit over 90ms. The direction reverses when the menu flips above the field. Rotate the disclosure arrow in 130ms. The short check settles over 110ms without bounce. Highlight and keyboard focus remain immediate; do not stagger items or animate layout. Reduced-motion and forced-color modes use instantaneous state changes. Native Select still follows the operating system.

## Sources

The disclosure uses the shared ceramic press. Open state is recessed; the chevron turns over 130ms. Show the source tray immediately instead of animating its height or individual rows. Reduced motion and forced colors remove movement without losing the disclosure state.

## Accordion

Keep the measure fixed. The panel reserves its final space immediately; animate its inner content with opacity and at most 2px of translation (115ms). The shared ceramic trigger settles recessed as the plus becomes a minus (105ms). Reduced motion and forced colors remove animation.

## Anchored overlays

Popover and Tooltip fade and move at most 3px toward the anchor over 110ms. Only the popup moves; focus and controls are active immediately. Reduced motion and forced colors omit movement.

## Spinner

Only an active wait rotates the indicator. Reduced motion and forced colors keep a stationary ring and visible state text; do not animate surrounding content.

## File Tree

Folders share the 1.5px press. Expanded folders remain recessed, and the plus stem settles out over 105ms. Children appear at their final size; leave room between rows for the rim and focus outline. Reduced motion and forced colors omit the icon transition.
