---
type: motion
keywords: [svg, path, stroke, draw, line animation, morph, lottie, icons animation, diagram]
tags: [motion]
---
# SVG and path animation

## Line draw
```css
.draw path { stroke-dasharray: var(--len); stroke-dashoffset: var(--len); animation: draw 1.2s var(--ease-out) forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }
```
Set `--len` from `path.getTotalLength()` or use `pathLength="1"` on the path and `--len: 1`.

## Pulses along a diagram
Animate a short dash travelling along a connector: `stroke-dasharray: 0.08 0.92; pathLength="1"`, animate `stroke-dashoffset` from 1 to 0 over 1.6-2.4s linear, infinite, staggered per lane.

## Morph
Shape morphs need equal point counts; use GSAP MorphSVG (free in GSAP 3.13+) or Flubber for arbitrary shapes.

## Lottie / dotLottie
For illustrator-made sequences (onboarding, empty states). Keep under 100KB, play once or on hover, provide a static frame for reduced motion.

## Rive
For interactive state-machine animation (mascots, toggles with character). Use when an animation must react to input, not just play.
