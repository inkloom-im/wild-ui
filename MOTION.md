# Motion contract

## Classic Wild

Classic Wild action keys keep their position on hover. Contact replaces one bottom rim with a short inset line and travels the rim height without scaling the label: 2px on fine pointers, 1px on coarse pointers. Press takes 55ms. Desktop release uses a 240ms damped spring; touch layouts return over 160ms without overshoot. The Wild Theme mirrors touch contact when the browser defers :active, leaving scroll, focus and click to the browser. Cancellation clears it immediately. Keyboard activation uses the same press and release. Reduced motion keeps the inset without movement; forced colors highlight the border. Keep keyboard focus visible throughout.

Switch, slider and segmented values change immediately. In Wild, the switch thumb compresses on contact, then slides within its rail in 145ms. A 190ms contact effect settles near the stop without crossing it. A slider thumb follows the pointer and rebounds vertically when released. A selected segment's face seats over 280ms while its hit target stays put. Reduced motion and forced colors omit this movement. Skeletons sweep twice (1.15s each) and then rest. Reduced motion, forced colors, and the explicit static option show the same placeholder without a sweep.

## Product Wild

Product does not use the Classic 2px/1px primary-key rim. Its primary action travels the 3px desktop / 2px touch rim; ordinary physical keys use a 1px lip and shorter press. Controls that should not shift layout (navigation, table rows, file trees, menu items and selection rails) change their complete face and inset contact mark without reflowing the layout. Focus, selection, expansion and error do not come from motion; preserve their indications when contact is interrupted or cancelled. In reduced motion, change paint only; in forced colors keep a visible outline. The shared interaction behaviors below remain in effect unless a recipe opts out of their animation.

## Dropdowns

The themed Select and Combobox enter over 150ms from 4px toward the trigger, and exit over 90ms. The direction reverses when the menu flips above the field. Rotate the disclosure arrow in 130ms. The short check settles over 110ms without bounce. Highlight and keyboard focus remain immediate; do not stagger items or animate layout. Reduced-motion and forced-color modes use instantaneous state changes. Native Select still follows the operating system.

## Sources

The disclosure uses the shared ceramic press. Open state is recessed; the chevron turns over 130ms. Show the source tray immediately instead of animating its height or individual rows. Reduced motion and forced colors remove movement without losing the disclosure state.

## Accordion

Keep the measure fixed. The panel reserves its final space immediately; animate its inner content with opacity and at most 2px of translation (115ms). The shared ceramic trigger settles recessed as the plus becomes a minus (105ms). Reduced motion and forced colors remove animation.

## Anchored overlays

Popover and Tooltip fade and move at most 3px toward the anchor over 110ms. Only the popup moves; focus and controls are active immediately. Reduced motion and forced colors omit movement.

Dialog, Drawer, Sheet, menus and Toast settle into place on entry. In Wild, the layer uses the sampled spring over 280ms. Menus enter from their anchor, side panels enter from their open edge and Toast rises from below. Focus and interaction follow native and Base UI behavior throughout.

Reasoning keeps the frame in place while the chevron rotates and its details settle over 280ms. A citation changes face on hover and rests in the well while its source is open.

## Chart and Trace

Chart and progress values update immediately. Their fills move to their new widths over 260ms and 230ms respectively, stopping at the measurement. Trace draws parent and child spans on the same scale. Expanding a span settles its notes into the well over 220ms. These are static with reduced motion or forced colors.

## Spinner

Only an active wait rotates the indicator. Reduced motion and forced colors keep a stationary ring and visible state text; do not animate surrounding content.

## File Tree

Folders share the 1.5px press (1px on coarse pointers). Expanded folders remain recessed, and the plus stem settles out over 105ms. Children appear at their final size. The selected file rises over 345ms in Wild. Reduced motion and forced colors show selection and disclosure immediately.

## AI workbench review

In Wild, a newly cited file lands in the prompt well with a 300ms spring. The layout updates immediately, and the chip scales briefly past its resting size. Reduced motion and forced colors show the chip immediately.

The send and accept keys, and the full sealed artifact, use the shared Wild press. Unsealing reveals the review content immediately. The wax seal and the revealed sheet settle over 439ms. Accepting a change stamps the result and fills the recessed progress rail while the updated text is already visible. A batch applies in one update and staggers the new stamps by up to 320ms. Confirmation uses the same stamp motion for the decision. Reduced motion and forced colors present each state immediately.
