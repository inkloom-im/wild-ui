# Motion contract

Buttons and action links share a physical press: 1.5px downward, 70ms, with a restrained return and no bounce. A pressed button also changes its shadow, so no motion is needed to understand its state. Switch and segmented selection are immediate. Skeletons sweep twice (1.15s each) and then rest. Reduced motion, forced colors, and the explicit static option show the same placeholder without a sweep. In `prefers-reduced-motion: reduce`, the press does not move or animate. Avoid hiding keyboard focus during any transition.

## Dropdowns

The themed Select and Combobox enter over 150ms from 4px toward the trigger, and exit over 90ms. The direction reverses when the menu flips above the field. Rotate the disclosure arrow in 130ms. The short check settles over 110ms without bounce. Highlight and keyboard focus remain immediate; do not stagger items or animate layout. Reduced-motion and forced-color modes use instantaneous state changes. Native Select still follows the operating system.
