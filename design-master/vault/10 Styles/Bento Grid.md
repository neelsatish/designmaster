---
type: style
aliases: [Bento, Bento box]
keywords: [bento, grid, tiles, features, apple, showcase, modular, cards, overview, product]
best_for: [product feature sections, personal homepages, dashboards overview, launch pages]
avoid_for: [long reading, checkout flows]
mode: either
energy: 5
motion: 5
density: 6
tags: [style]
---

# Bento Grid

Features as a puzzle of rounded tiles of different sizes, each tile one idea with one visual.

**Knobs:** energy 5/10, motion 5/10, density 6/10, either mode. See [[Choosing a style]].

## Use it for
- product feature sections
- personal homepages
- dashboards overview
- launch pages

## Keep it away from
- long reading
- checkout flows

## Signature moves
- CSS grid with 4-6 columns and tiles spanning 1x1 to 2x2; never all equal
- One hero tile carrying a live UI fragment or product shot
- Consistent 16-24px gap and 20-28px radius; tiles share one surface colour
- Each tile: a 1-line title, one number or visual, no paragraphs
- A single tile breaks the palette to create a focal point

## Starter tokens
```css
:root { --bg:#0b0b0c; --tile:#161618; --ink:#f4f4f5; --muted:#a1a1aa; --accent:#7dd3fc; --radius:24px; --gap:16px; }
```
Palette: [[Palettes#Graphite and signal]]. Type: [[Font pairings#Grotesk solo]]. Wire them through [[Design tokens]].

## Motion
Each tile owns a small loop (a counter, a cursor, a chart drawing) in 2.5-4s cycles; tiles lift 2px on hover. No staggered scroll reveals. Base timings in [[Easing and duration]].

## Never
- Equal-size tiles in a boring 3x3
- Paragraphs inside tiles
- Every tile a different colour
- Anything on the [[AI slop tells]] list

## Related
[[Monochrome Dark]], [[Glassmorphism]], [[SaaS Clean]]
