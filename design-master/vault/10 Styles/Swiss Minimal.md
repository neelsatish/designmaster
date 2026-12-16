---
type: style
aliases: [International Typographic Style, Minimalism]
keywords: [minimal, swiss, clean, grid, whitespace, functional, neutral, professional, simple]
best_for: [SaaS marketing, documentation, enterprise tools, agencies, annual reports]
avoid_for: [kids products, games, nightlife]
mode: light
energy: 3
motion: 3
density: 4
tags: [style]
---

# Swiss Minimal

Order as the aesthetic. A strict grid, one sans family, black on white with a single accent, and generous space doing the decorating.

**Knobs:** energy 3/10, motion 3/10, density 4/10, light mode. See [[Choosing a style]].

## Use it for
- SaaS marketing
- documentation
- enterprise tools
- agencies
- annual reports

## Keep it away from
- kids products
- games
- nightlife

## Signature moves
- 12-column grid with visible alignment: every edge lands on a column line
- Huge flush-left headline (clamp 48-96px), tight tracking (-0.02em), no centred blocks
- One accent colour used for exactly one job (links and the primary button)
- Hairline rules (1px) to separate sections instead of cards or shadows
- Numbers and labels in tabular figures; small caps labels at 12-13px with +0.06em tracking

## Starter tokens
```css
:root { --bg:#ffffff; --ink:#0a0a0a; --muted:#5b5b5b; --rule:#e5e5e5; --accent:#e4002b; --radius:0px; }
```
Palette: [[Palettes#Swiss signal]]. Type: [[Font pairings#Grotesk solo]]. Wire them through [[Design tokens]].

## Motion
Quiet. 150-200ms opacity and colour transitions, underline draws on links, no bounce. The hero headline may enter line by line once. Base timings in [[Easing and duration]].

## Never
- Rounded pill buttons with gradients
- More than one accent
- Centred hero with a floating mockup
- Anything on the [[AI slop tells]] list

## Related
[[Editorial Magazine]], [[Bauhaus Geometric]], [[Monochrome Dark]]
