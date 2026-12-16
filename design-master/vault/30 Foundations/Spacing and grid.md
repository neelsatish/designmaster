---
type: foundation
keywords: [spacing, grid, layout, rhythm, gap, margin, padding, 8pt, columns]
tags: [foundation]
---
# Spacing and grid

## Scale
Use a 4px base with an 8px rhythm: `4, 8, 12, 16, 24, 32, 48, 64, 96, 128`. Nothing off-scale.
```css
--space-1:4px; --space-2:8px; --space-3:12px; --space-4:16px; --space-5:24px;
--space-6:32px; --space-7:48px; --space-8:64px; --space-9:96px; --space-10:128px;
```

## Proximity
Space inside a group < space between groups < space between sections. A good default: 8-12 inside, 24-32 between, 96-160 between sections on desktop (64-96 mobile).

## Grid
- 12 columns desktop, 8 tablet, 4 mobile. Gutters 24px desktop, 16px mobile.
- Container: `max-width: 1200-1320px` for marketing, full-width fluid for apps; side padding `clamp(16px, 5vw, 64px)`.
- Equal left and right content edges on every section.
- Text never spans the full grid: cap at `65ch`.

## Section height
On marketing pages plan in screens: a section is one or two viewport heights at 1440x900; the hero alone owns screen one.

Related: [[Layout composition]], [[Responsive design]].
