# Motion contract

The primary motion is the button press: 1.5px downward, 70ms, with a restrained return and no bounce. A pressed button also changes its shadow, so no motion is needed to understand its state. Switch and segmented selection are immediate. Skeletons sweep twice (1.15s each) and then rest. Reduced motion, forced colors, and the explicit static option show the same placeholder without a sweep. In `prefers-reduced-motion: reduce`, the press does not move or animate. Avoid hiding keyboard focus during any transition.
