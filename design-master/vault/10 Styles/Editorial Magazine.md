---
type: style
aliases: [Editorial, Magazine layout]
keywords: [editorial, magazine, serif, story, journal, blog, publication, longform, culture, news]
best_for: [publications, blogs, portfolios of writers, cultural institutions, longform product stories]
avoid_for: [dense dashboards, developer tools]
mode: light
energy: 5
motion: 3
density: 6
tags: [style]
---

# Editorial Magazine

The page reads like a well art-directed print issue: big serif display type, columns, pull quotes, photographs cropped with intent.

**Knobs:** energy 5/10, motion 3/10, density 6/10, light mode. See [[Choosing a style]].

## Use it for
- publications
- blogs
- portfolios of writers
- cultural institutions
- longform product stories

## Keep it away from
- dense dashboards
- developer tools

## Signature moves
- Display serif at 72-140px with tight leading (0.95-1.05) and optical size where available
- Asymmetric multi-column grid; text column 60-70ch; images break the grid edge
- Drop cap or oversized kicker numeral to open a story
- Pull quotes set large in italic, hung into the margin
- Captions in small grotesk, bylines and dates as metadata rows

## Starter tokens
```css
:root { --bg:#f6f3ee; --ink:#141210; --muted:#6b645b; --rule:#d8d1c6; --accent:#b3261e; --radius:0px; }
```
Palette: [[Palettes#Newsprint]]. Type: [[Font pairings#Serif display + grotesk body]]. Wire them through [[Design tokens]].

## Motion
Low. Image zoom 1.02 on hover, underline draws, a reading-progress hairline. Text never fades in on scroll. Base timings in [[Easing and duration]].

## Never
- Card grids with drop shadows
- Gradient buttons
- Icons as decoration
- Anything on the [[AI slop tells]] list

## Related
[[Swiss Minimal]], [[Luxury Minimal]], [[Paper and Ink]]
