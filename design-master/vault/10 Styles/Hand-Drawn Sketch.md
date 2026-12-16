---
type: style
aliases: [Sketchy, Doodle, Notebook]
keywords: [hand-drawn, sketch, doodle, notebook, whiteboard, casual, indie, friendly, explainer]
best_for: [explainers, indie tools, education, personal blogs, what-if videos]
avoid_for: [luxury, finance]
mode: light
energy: 6
motion: 5
density: 4
tags: [style]
---

# Hand-Drawn Sketch

Wobbly strokes, marker highlights and notebook paper: approachable and human, like a whiteboard explainer.

**Knobs:** energy 6/10, motion 5/10, density 4/10, light mode. See [[Choosing a style]].

## Use it for
- explainers
- indie tools
- education
- personal blogs
- what-if videos

## Keep it away from
- luxury
- finance

## Signature moves
- Rough.js or SVG-filtered wobbly borders
- Marker highlight behind key words
- Hand font for accents only; clean sans for body
- Arrows and circles annotating real UI

## Starter tokens
```css
:root { --bg:#fdfbf4; --ink:#222; --marker:#ffe066; --red:#e63946; --blue:#1d70a2; }
```
Palette: [[Palettes#Notebook]]. Type: [[Font pairings#Hand + clean sans]]. Wire them through [[Design tokens]].

## Motion
Strokes draw on (stroke-dashoffset), boiling line effect at 8-12fps for character, annotations pop in. Base timings in [[Easing and duration]].

## Never
- Hand font for body text
- Anything on the [[AI slop tells]] list

## Related
[[Playful Toy]], [[Paper and Ink]], [[Organic Natural]]
