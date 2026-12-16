---
type: style
aliases: [Bauhaus, Constructivist]
keywords: [bauhaus, geometric, primary, circle, modernist, architecture, poster, constructivist]
best_for: [architecture, museums, design schools, posters, event branding]
avoid_for: [data-dense apps]
mode: light
energy: 6
motion: 4
density: 4
tags: [style]
---

# Bauhaus Geometric

Circles, squares and triangles in red, yellow, blue and black on cream; type and shape locked into one composition.

**Knobs:** energy 6/10, motion 4/10, density 4/10, light mode. See [[Choosing a style]].

## Use it for
- architecture
- museums
- design schools
- posters
- event branding

## Keep it away from
- data-dense apps

## Signature moves
- Primary shapes as structural layout elements, not decoration
- Geometric sans (Futura-like) in caps, rotated 90deg labels
- Strict primaries + black + cream

## Starter tokens
```css
:root { --bg:#f2ead8; --red:#d62828; --yellow:#f7b801; --blue:#1d4e89; --ink:#111; }
```
Palette: [[Palettes#Bauhaus primaries]]. Type: [[Font pairings#Geometric sans]]. Wire them through [[Design tokens]].

## Motion
Shapes slide and rotate into composition on load, mechanical easing (cubic-bezier(.7,0,.3,1)). Base timings in [[Easing and duration]].

## Never
- Gradients
- Soft shadows
- Anything on the [[AI slop tells]] list

## Related
[[Swiss Minimal]], [[Memphis Pop]], [[Art Deco]]
