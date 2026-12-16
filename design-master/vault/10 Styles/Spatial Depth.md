---
type: style
aliases: [Spatial UI, VisionOS, Layered depth]
keywords: [spatial, visionos, depth, 3d, layers, parallax, immersive, ar, vr]
best_for: [AR/VR products, immersive launches, media apps]
avoid_for: [data-dense tools, low-end devices]
mode: dark
energy: 5
motion: 7
density: 4
tags: [style]
---

# Spatial Depth

UI floats in layered depth: glass windows at different z, parallax with the pointer, soft light and shadows grounding them.

**Knobs:** energy 5/10, motion 7/10, density 4/10, dark mode. See [[Choosing a style]].

## Use it for
- AR/VR products
- immersive launches
- media apps

## Keep it away from
- data-dense tools
- low-end devices

## Signature moves
- 3+ depth layers with distinct blur and scale
- Pointer-driven parallax (max 8-12px) and tilt (max 4deg) on hero only
- Ornaments and controls detached from windows

## Starter tokens
```css
:root { --glass:rgba(255,255,255,.12); --blur:blur(30px); --radius:32px; --ink:#fff; }
```
Palette: [[Palettes#Aurora night]]. Type: [[Font pairings#Grotesk solo]]. Wire them through [[Design tokens]].

## Motion
Physics-based springs, depth-aware transitions (scale + blur), 60fps or degrade to static. Base timings in [[Easing and duration]].

## Never
- Tilt on every card
- Parallax on text
- Anything on the [[AI slop tells]] list

## Related
[[Glassmorphism]], [[Cosmic Sci-Fi]], [[Aurora Gradient]]
