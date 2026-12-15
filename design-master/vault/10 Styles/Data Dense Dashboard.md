---
type: style
aliases: [Dashboard, Analytics UI, Admin]
keywords: [dashboard, analytics, admin, data, dense, table, metrics, monitoring, trading, ops]
best_for: [admin panels, trading, observability, CRM, ops tools]
avoid_for: [marketing pages]
mode: either
energy: 3
motion: 3
density: 9
tags: [style]
---

# Data Dense Dashboard

Information first: compact rows, tabular numbers, small multiples, restrained colour saved for meaning.

**Knobs:** energy 3/10, motion 3/10, density 9/10, either mode. See [[Choosing a style]].

## Use it for
- admin panels
- trading
- observability
- CRM
- ops tools

## Keep it away from
- marketing pages

## Signature moves
- 13-14px base, 28-32px row height, tabular-nums everywhere
- Colour only for status and series; neutral chrome
- KPI row then charts then the table; filters persist in the URL
- Sticky headers, resizable columns, keyboard navigation

## Starter tokens
```css
:root { --bg:#f7f7f8; --surface:#fff; --ink:#111827; --muted:#6b7280; --border:#e5e7eb; --pos:#15803d; --neg:#b91c1c; --radius:6px; }
```
Palette: [[Palettes#Graphite and signal]]. Type: [[Font pairings#Inter + JetBrains Mono]]. Wire them through [[Design tokens]].

## Motion
Functional only: 120ms state changes, numbers tween on update, skeletons while loading. No decorative motion. Base timings in [[Easing and duration]].

## Never
- Pie charts with 9 slices
- Rainbow series colours
- Gradients on charts
- Anything on the [[AI slop tells]] list

## Related
[[Monochrome Dark]], [[SaaS Clean]], [[Terminal CLI]]
